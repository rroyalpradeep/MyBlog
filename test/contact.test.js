const assert = require("node:assert/strict");
const { test } = require("node:test");
const nodemailer = require("nodemailer");

const envKeys = ["SMTP_USER", "SMTP_PASS", "SMTP_TO"];

async function withApp(t, environment, transportMock) {
    const previous = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
    for (const key of envKeys) {
        if (environment[key] === undefined) delete process.env[key];
        else process.env[key] = environment[key];
    }
    t.after(() => {
        for (const key of envKeys) {
            if (previous[key] === undefined) delete process.env[key];
            else process.env[key] = previous[key];
        }
        delete require.cache[require.resolve("../index.js")];
    });

    t.mock.method(nodemailer, "createTransport", transportMock);
    delete require.cache[require.resolve("../index.js")];
    const app = require("../index.js");
    const server = app.listen(0, "127.0.0.1");
    t.after(() => new Promise((resolve, reject) =>
        server.close(error => error ? reject(error) : resolve())
    ));
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    return `http://127.0.0.1:${server.address().port}`;
}

function submit(base) {
    return fetch(base + "/Contact", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            name: "Sample Visitor",
            email: "visitor@example.invalid",
            message: "Synthetic contact message"
        })
    });
}

test("missing credentials do not initialize SMTP or disable ordinary pages", async t => {
    const base = await withApp(t, {}, () => assert.fail("SMTP must not initialize"));
    assert.equal((await fetch(base + "/posts")).status, 200);
    assert.equal((await fetch(base + "/Contact")).status, 200);
    const response = await submit(base);
    assert.equal(response.status, 503);
    assert.equal(await response.text(), "Contact email is not configured.");
});

test("partial credentials fail safely", async t => {
    const base = await withApp(t, { SMTP_USER: "sender@example.invalid" }, () => assert.fail("SMTP must not initialize"));
    assert.equal((await submit(base)).status, 503);
});

test("configured SMTP uses environment auth and defaults the recipient to the sender", async t => {
    let sent;
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only"
    }, options => {
        assert.deepEqual(options, {
            service: "gmail",
            auth: { user: "sender@example.invalid", pass: "synthetic-password-only" }
        });
        return { sendMail: async mail => { sent = mail; } };
    });
    const response = await submit(base);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Email sent successfully/);
    assert.equal(sent.from, "sender@example.invalid");
    assert.equal(sent.to, "sender@example.invalid");
    assert.equal(sent.replyTo, "visitor@example.invalid");
    assert.match(sent.text, /Synthetic contact message/);
});

test("configured SMTP_TO overrides the recipient", async t => {
    let sent;
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only",
        SMTP_TO: "recipient@example.invalid"
    }, () => ({ sendMail: async mail => { sent = mail; } }));
    const response = await submit(base);
    assert.equal(response.status, 200);
    assert.equal(sent.to, "recipient@example.invalid");
});

test("delivery failure returns a generic response without logging credential-like details", async t => {
    const logger = t.mock.method(console, "error", () => {});
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only"
    }, () => ({ sendMail: async () => { throw new Error("synthetic sensitive detail"); } }));
    const response = await submit(base);
    assert.equal(response.status, 500);
    assert.equal(await response.text(), "Error sending email.");
    assert.deepEqual(logger.mock.calls.map(call => call.arguments), [["Contact email delivery failed."]]);
});

test("contact form rejects malformed or multiple reply addresses before SMTP", async t => {
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only"
    }, () => ({ sendMail: async () => assert.fail("Invalid contact must not reach SMTP") }));

    for (const email of [
        ["visitor@example.invalid", "second@example.invalid"],
        { address: "visitor@example.invalid" },
        "visitor@example.invalid, second@example.invalid",
        "Visitor <visitor@example.invalid>",
        "visitor@example.invalid\r\n",
        "not-an-email",
        "x".repeat(65) + "@example.invalid",
        ""
    ]) {
        const response = await fetch(base + "/Contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "Visitor", email, message: "Test message" })
        });
        assert.equal(response.status, 400);
    }

    const form = new URLSearchParams({
        name: "Visitor",
        email: "visitor@example.invalid",
        message: "Test message"
    });
    form.append("email", "second@example.invalid");
    const duplicate = await fetch(base + "/Contact", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form
    });
    assert.equal(duplicate.status, 400);
});

test("contact form rejects missing, non-string, and overlong fields before SMTP", async t => {
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only"
    }, () => ({ sendMail: async () => assert.fail("Invalid contact must not reach SMTP") }));

    for (const fields of [
        { name: "", message: "Test message" },
        { name: ["Visitor"], message: "Test message" },
        { name: "x".repeat(151), message: "Test message" },
        { name: "Visitor", message: " " },
        { name: "Visitor", message: { value: "Test message" } },
        { name: "Visitor", message: "x".repeat(5001) }
    ]) {
        const response = await fetch(base + "/Contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "visitor@example.invalid", ...fields })
        });
        assert.equal(response.status, 400);
    }
});

test("ordinary single-mailbox reply addresses and multiline messages remain supported", async t => {
    let sent;
    const base = await withApp(t, {
        SMTP_USER: "sender@example.invalid",
        SMTP_PASS: "synthetic-password-only"
    }, () => ({ sendMail: async mail => { sent = mail; } }));
    const response = await fetch(base + "/Contact", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            name: "Sample Visitor",
            email: "visitor.name+contact@example.invalid",
            message: "First line\nSecond line"
        })
    });
    assert.equal(response.status, 200);
    assert.equal(sent.replyTo, "visitor.name+contact@example.invalid");
    assert.match(sent.text, /First line\nSecond line/);
});

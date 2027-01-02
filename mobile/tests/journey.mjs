/** One person's walk through the whole app, used in a browser and on a real Android system. */
import assert from "node:assert/strict";

export async function journey(page, server, { shot, back, photo }) {
  const s = server.state, tap = (name, exact = true) => page.getByRole("button", { name, exact }).first().click();
  const sees = (text) => page.getByText(text).first().waitFor({ timeout: 20000 });
  const tab = (name) => page.getByRole("navigation").getByRole("button", { name }).click();

  await sees("Welcome to ReadMyReport"); await shot("01-sign-in");
  await page.getByLabel("Email").fill("test@example.com");
  await page.getByRole("textbox", { name: "Password" }).fill("wrong-password"); await tap("Sign in");
  await sees("That email or password is not right.");
  await page.getByRole("textbox", { name: "Password" }).fill("right-password"); await tap("Sign in");
  await sees("Not just the numbers."); await shot("02-home-first-visit");
  await tap("Diabetes"); await sees("blood sugar"); await tap(/HOMA-IR/, false); await sees("An insulin-resistance estimate");

  // No upload without consent.
  await page.getByTestId("pdf").setInputFiles({ name: "my report.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") });
  await sees("Before you begin"); await tap("Continue"); await sees("Please tick the first choice"); assert.equal(s.reports.length, 0);
  await page.getByText("Read and explain my reports").click(); await shot("03-consent"); await tap("Continue");
  await sees("my report.pdf"); await shot("04-pdf-chosen"); await tap("Read my report");
  await sees("3 of 8 results are outside"); assert.equal(s.upload.pdf, true); assert.deepEqual(s.consents, { analysis: true, longitudinal_storage: false, email: false });
  await shot("05-explanation");
  await sees("Hemoglobin: what your result means."); await tap("Add"); await sees("Added");
  await tap("Report a wrong explanation"); await page.locator("textarea").fill("Value is wrong"); await tap("Send"); await sees("Thank you. We will look into it.");
  assert.equal(s.feedback[0].rating, "down"); assert.equal(s.feedback[0].reportId, s.reports[0].id); await tap("Close");
  await back(); await sees("Your results"); await shot("06-home-my-results");

  if (photo) {
    s.nextUrgent = true;
    await tap("Take photos"); await photo(); await sees("Keep each page flat");
    await page.locator(".thumbs img").first().waitFor({ timeout: 20000 }); await shot("07-photos"); await tap("Read my report");
    await sees("Check your values"); assert.equal(s.upload.images, 1); assert.equal(s.upload.exif, false);
    await sees("We're not sure. Check this with your report."); await shot("08-check-values");
    await page.getByLabel("Vitamin D (25-OH)").fill("abc"); await tap("These are right. Explain them"); await sees("Please enter a number.");
    await page.getByLabel("Vitamin D (25-OH)").fill("18"); await tap("These are right. Explain them");
    await sees("Contact a doctor now"); assert.deepEqual(s.corrections, [{ index: 1, value: "18" }]); await shot("09-urgent");
    assert.equal(await page.getByRole("link", { name: "Call 112" }).getAttribute("href"), "tel:112"); await back();
  }
  await tab("My reports"); await sees("4 of 8 results are within"); await shot("10-my-reports");
  const had = s.reports.length;
  await tap("Delete this report"); await sees("This cannot be undone."); await shot("11-delete"); await back(); assert.equal(s.reports.length, had, "Back must cancel a delete");
  await tap("Delete this report"); await tap("Delete report"); await page.getByText("Delete this report?").waitFor({ state: "detached" }); assert.equal(s.reports.length, had - 1);
  await tab("Questions"); await sees("My hemoglobin is 11.2."); await tap("Write my own question"); await page.locator("textarea").fill("Is my vitamin D low?"); await tap("Save");
  await sees("Is my vitamin D low?"); await page.getByRole("checkbox").first().check(); await shot("12-questions");

  await tab("Settings"); await shot("13-settings"); await tap(/^Language/, false); await sees("मेरी सहमति"); await shot("14-settings-hindi");
  await tab("होम"); await shot("15-home-hindi");
  if (s.reports.length) { await tap("पूरी रिपोर्ट खोलें"); await sees("आपके रिज़ल्ट का मतलब, हिंदी में।"); await shot("16-explanation-hindi");
    const english = await page.evaluate(() => [...document.querySelectorAll(".page h1,.page h2,.page h4,.page p,.btn,.flag")].map((e) => e.textContent).filter((x) => /[a-z]{4,}/i.test(x.replace(/ReadMyReport|readmyreport.com|Hemoglobin|Vitamin|Cholesterol|Platelet Count|Creatinine|Estimated Average Glucose|Kindly correlate clinically|mmol|PDF/gi, "")) && !/[\u0900-\u097f]/.test(x)));
    assert.deepEqual(english, [], "English left on a Hindi screen"); await back(); }
  await tab("सेटिंग्स"); await tap(/^भाषा/, false); await sees("My consent choices");
  s.limit = 1; await tab("Home"); await page.getByTestId("pdf").setInputFiles({ name: "b.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }); await tap("Read my report");
  await sees("reached the number of reports"); const words = await page.locator("body").innerText(); assert.doesNotMatch(words, /upgrade|price|₹|\$|pro\b|razorpay/i); await back();
  await tab("Settings"); await tap("Delete my account"); await tap("Yes, delete everything"); await sees("Your account has been deleted."); assert.equal(s.gone, true);
}

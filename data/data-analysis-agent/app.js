import { renderDataAnalysisAgent } from "./showcase.js";

const root = document.getElementById("showcase-content");
const bundleUrl = new URL("../data/demo-bundle.v1.json", import.meta.url);

async function start() {
  try {
    const response = await fetch(bundleUrl, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Saved results request failed (${response.status}).`);
    const bundle = await response.json();
    if (bundle.bundle_schema_version !== "1.1" || !Array.isArray(bundle.demo_examples)) {
      throw new Error("The Data Analysis Agent examples require bundle version 1.1.");
    }
    renderDataAnalysisAgent(root, bundle, { context: "standalone" });
  } catch (error) {
    root.replaceChildren();
    const heading = document.createElement("h1");
    const message = document.createElement("p");
    heading.textContent = "Saved examples are unavailable";
    message.textContent = `${error?.message ?? error} Serve the docs folder over HTTP to preview this page.`;
    root.append(heading, message);
  }
}

start();

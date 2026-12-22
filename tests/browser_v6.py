"""Run against a Vite preview with playwright installed and Chromium available."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width in (390, 1280):
        page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
        page.goto(os.getenv("BASE_URL","http://localhost:4173")+"/lab?card=00022")
        page.get_by_text("Catch the Chicken", exact=True).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button",name="Save",exact=True).click()
        page.get_by_role("button",name="Saved",exact=True).click()
        page.get_by_text("On this device").wait_for()
        page.get_by_role("button",name="Solo",exact=True).click()
        page.get_by_role("button",name="Shuffle",exact=True).click()
        page.get_by_role("button",name="Open floor",exact=True).click()
        page.get_by_role("button",name="PNG",exact=True).wait_for()
        page.close()
    browser.close()

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

const ROOT_DIR = path.resolve(__dirname, '../..');
const FORBIDDEN_GRADIENT_RE =
  /linear-gradient|radial-gradient|conic-gradient|repeating-linear-gradient|repeating-radial-gradient|repeating-conic-gradient|<linearGradient|<radialGradient/i;

function walkFiles(dir: string, predicate: (filePath: string) => boolean): string[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function assertNoGradientInDom(container: HTMLElement, contextLabel: string) {
  const allElements = container.querySelectorAll('*');
  for (const el of allElements) {
    const inlineStyle = el.getAttribute('style') ?? '';
    if (FORBIDDEN_GRADIENT_RE.test(inlineStyle)) {
      throw new Error(
        `Forbidden gradient found in inline style (${contextLabel}): ${inlineStyle}`
      );
    }
    const tag = el.tagName.toLowerCase();
    if (tag === 'lineargradient' || tag === 'radialgradient') {
      throw new Error(
        `Forbidden SVG gradient element <${tag}> found in DOM (${contextLabel})`
      );
    }
  }
  expect(FORBIDDEN_GRADIENT_RE.test(container.innerHTML)).toBe(false);
}

describe('Solid-color zero-gradient compliance across source, compiled CSS, and rendered DOM', () => {
  it('contains zero gradient definitions in index.html, src/**/*.css, and src/**/*.{ts,tsx}', () => {
    const indexHtmlPath = path.join(ROOT_DIR, 'index.html');
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
    expect(FORBIDDEN_GRADIENT_RE.test(indexHtml)).toBe(false);

    const srcDir = path.join(ROOT_DIR, 'src');
    const testDirPrefix = path.join(srcDir, 'test') + path.sep;
    const sourceFiles = walkFiles(
      srcDir,
      (p) =>
        !p.startsWith(testDirPrefix) &&
        (p.endsWith('.css') || p.endsWith('.ts') || p.endsWith('.tsx'))
    );

    expect(sourceFiles.length).toBeGreaterThan(0);
    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(
        FORBIDDEN_GRADIENT_RE.test(content),
        `Gradient keyword detected in ${path.relative(ROOT_DIR, filePath)}`
      ).toBe(false);
    }
  });

  it('contains zero gradient definitions in compiled dist/assets/*.css when dist/ exists', () => {
    const distAssetsDir = path.join(ROOT_DIR, 'dist', 'assets');
    if (!fs.existsSync(distAssetsDir)) {
      return;
    }
    const cssFiles = walkFiles(distAssetsDir, (p) => p.endsWith('.css'));
    expect(cssFiles.length).toBeGreaterThan(0);
    for (const cssFile of cssFiles) {
      const css = fs.readFileSync(cssFile, 'utf8');
      expect(
        FORBIDDEN_GRADIENT_RE.test(css),
        `Gradient keyword detected in compiled CSS ${path.relative(ROOT_DIR, cssFile)}`
      ).toBe(false);
    }
  });

  it('renders zero gradient inline styles or SVG gradients across Storefront and Pharmacist Portal views', async () => {
    const user = userEvent.setup();
    const { container } = render(React.createElement(App));

    // Storefront: Search view
    assertNoGradientInDom(container, 'Storefront SearchView');

    // Storefront: Comparison view
    await user.type(screen.getByLabelText(/Search Medicine/i), 'Napa');
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));
    assertNoGradientInDom(container, 'Storefront ComparisonView');

    // Storefront: Checkout view
    await user.click(
      screen.getAllByRole('button', { name: /Reserve & Checkout/i })[0]
    );
    assertNoGradientInDom(container, 'Storefront CheckoutView');

    // Storefront: Order Tracking view
    await user.click(
      screen.getByRole('button', { name: /Confirm & Reserve Stock/i })
    );
    assertNoGradientInDom(container, 'Storefront OrderTrackingView');

    // Pharmacist Portal: Orders, Inventory, Profile
    await user.click(
      screen.getByRole('button', { name: /^Pharmacist Portal/i })
    );
    assertNoGradientInDom(container, 'Portal OrderQueuePanel');

    await user.click(
      screen.getByRole('button', { name: /Inventory & Counter Invoicing/i })
    );
    assertNoGradientInDom(container, 'Portal InventoryCounterPanel');

    await user.click(
      screen.getByRole('button', { name: /Shop Profile & Verification/i })
    );
    assertNoGradientInDom(container, 'Portal ShopProfilePanel');
  });
});

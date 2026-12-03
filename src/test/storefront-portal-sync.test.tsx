import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

describe('Customer Storefront & Pharmacist Portal cross-portal live sync', () => {
  it('supports multilingual search with explicit strength/form disambiguation and cold-chain/controlled exclusions', async () => {
    const user = userEvent.setup();
    render(<App />);

    const searchInput = screen.getByLabelText(/Search Medicine/i);
    const compareBtn = screen.getByRole('button', { name: /Compare Nearby Shops/i });

    // Never auto-selects before explicit strength & form choice
    expect(compareBtn).toBeDisabled();

    // Bangla query: নাপা
    await user.clear(searchInput);
    await user.type(searchInput, 'নাপা');
    expect(screen.getByText(/Matched Bangla term for Napa/i)).toBeInTheDocument();
    expect(screen.getByText('Napa 500mg Tablet')).toBeInTheDocument();
    expect(screen.getByText('Napa Extend 665mg Tablet')).toBeInTheDocument();
    expect(screen.getByText('Napa 120mg/5ml Syrup (60ml)')).toBeInTheDocument();
    expect(screen.getByText('Napa 500mg Suppository')).toBeInTheDocument();
    expect(compareBtn).toBeDisabled();

    // Transliterated query: pyarasitamol
    await user.clear(searchInput);
    await user.type(searchInput, 'pyarasitamol');
    expect(screen.getByText(/Matched transliterated term for Napa/i)).toBeInTheDocument();

    // Multi-token query highlights matching variants while keeping all variants visible
    await user.clear(searchInput);
    await user.type(searchInput, 'napa 500');
    expect(screen.getAllByText('Matched term').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Napa Extend 665mg Tablet')).toBeInTheDocument();

    // Excluded cold-chain product: Mixtard / ইনসুলিন
    await user.clear(searchInput);
    await user.type(searchInput, 'ইনসুলিন');
    const excludedAlert = screen.getByRole('alert', {
      name: /Excluded cold-chain and controlled products policy notice/i,
    });
    expect(within(excludedAlert).getByText(/Mixtard 30 HM Penfill/i)).toBeInTheDocument();
    expect(within(excludedAlert).getByText(/Excluded: Cold-Chain/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reserve & Checkout/i })).not.toBeInTheDocument();

    // Excluded controlled product: Sedil
    await user.clear(searchInput);
    await user.type(searchInput, 'Sedil');
    const controlledAlert = screen.getByRole('alert', {
      name: /Excluded cold-chain and controlled products policy notice/i,
    });
    expect(within(controlledAlert).getByText(/Sedil 5mg/i)).toBeInTheDocument();
    expect(within(controlledAlert).getByText(/Excluded: Controlled Medicine/i)).toBeInTheDocument();

    // Select explicit strength & dosage form for Napa 500mg Tablet (1 Pack)
    await user.clear(searchInput);
    await user.type(searchInput, 'Napa');
    await user.click(screen.getByRole('button', { name: /Pack \/ Box/i }));
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));

    expect(
      screen.getByRole('heading', { name: /Eligible Verified Pharmacies/i })
    ).toBeInTheDocument();
  });

  it('runs Shop A vs Shop B sorting/filtering and syncs Shop B last-pack counter invoice live across portals', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Select Napa 500mg Tablet (1 Pack)
    await user.type(screen.getByLabelText(/Search Medicine/i), 'Napa');
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));

    const getEligibleOrder = () =>
      screen
        .getAllByTestId(/^eligible-shop-/)
        .map((el) => el.getAttribute('data-testid'));

    // Nearest first: Shop A (0.5 km, BDT 140) before Shop B (1.2 km, BDT 115)
    expect(getEligibleOrder().slice(0, 2)).toEqual([
      'eligible-shop-shop-a',
      'eligible-shop-shop-b',
    ]);
    const shopACard = screen.getByTestId('eligible-shop-shop-a');
    expect(within(shopACard).getByText('0.5 km')).toBeInTheDocument();
    expect(within(shopACard).getByText('BDT 140')).toBeInTheDocument();

    const shopBCard = screen.getByTestId('eligible-shop-shop-b');
    expect(within(shopBCard).getByText('1.2 km')).toBeInTheDocument();
    expect(within(shopBCard).getAllByText('BDT 115').length).toBeGreaterThanOrEqual(1);
    expect(within(shopBCard).getAllByText('Free Delivery').length).toBeGreaterThanOrEqual(1);

    // Lowest delivered total: Shop B (BDT 115) first
    await user.click(screen.getByRole('button', { name: /Lowest delivered total/i }));
    expect(getEligibleOrder()[0]).toBe('eligible-shop-shop-b');

    // Free delivery only: filters strictly to Shop B
    const freeCheckbox = screen.getByRole('checkbox', { name: /Free delivery only/i });
    await user.click(freeCheckbox);
    expect(getEligibleOrder()).toEqual(['eligible-shop-shop-b']);
    await user.click(freeCheckbox);

    // Switch to Pharmacist Portal -> Shop B -> Inventory & Counter Invoicing -> sell last pack
    await user.click(screen.getByRole('button', { name: /Pharmacist Portal/i }));
    await user.click(screen.getByRole('button', { name: /Inventory & Counter Invoicing/i }));
    expect(
      screen.getByText(/Shop B Holds Exactly 1 Pack \(100 Tablets\) of Napa 500mg/i)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: /Quick Demo: Issue Counter Invoice for 1 Pack Napa 500mg/i,
      })
    );
    expect(screen.getByText('CINV-3001')).toBeInTheDocument();

    // Switch back to Customer Storefront -> Shop B is removed from eligible results for 1 Pack
    await user.click(screen.getByRole('button', { name: /Customer Storefront/i }));
    expect(screen.queryByTestId('eligible-shop-shop-b')).not.toBeInTheDocument();
    const ineligibleShopB = screen.getByTestId('ineligible-shop-shop-b');
    expect(
      within(ineligibleShopB).getByText(/Insufficient non-expired unreserved stock/i)
    ).toBeInTheDocument();
  });

  it('displays stale listing flags in both portals, clears on reconfirmation, and syncs Shop G verification', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Compare Napa 500mg Tablet
    await user.type(screen.getByLabelText(/Search Medicine/i), 'Napa');
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));

    // Shop C shows timestamp + Stale listing badge
    const shopCCard = screen.getByTestId('eligible-shop-shop-c');
    expect(
      within(shopCCard).getByText(/Stale listing — Reconfirmation needed/i)
    ).toBeInTheDocument();
    expect(within(shopCCard).getByText(/Last Stock Update/i)).toBeInTheDocument();

    // Shop G is initially excluded due to pending verification
    const shopGIneligible = screen.getByTestId('ineligible-shop-shop-g');
    expect(
      within(shopGIneligible).getByText(/Account verification pending/i)
    ).toBeInTheDocument();

    // Switch to Pharmacist Portal -> Shop C -> verify stale banner + timestamp -> Reconfirm Stock Now
    await user.click(screen.getByRole('button', { name: /Pharmacist Portal/i }));
    await user.click(screen.getByRole('button', { name: /Crescent Care & Meds/i }));
    await user.click(screen.getByRole('button', { name: /Inventory & Counter Invoicing/i }));

    expect(
      screen.getByText(/Stale listing — Reconfirmation needed/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/exceeds 24h freshness threshold/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Reconfirm Stock Now/i }));
    expect(
      screen.queryByText(/Stale listing — Reconfirmation needed/i)
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Stock Freshness Verified/i)).toBeInTheDocument();

    // Verify Shop G in Shop Profile & Verification
    await user.click(screen.getByRole('button', { name: /New Kalabagan Meds/i }));
    await user.click(screen.getByRole('button', { name: /Shop Profile & Verification/i }));
    await user.click(screen.getByRole('button', { name: /Approve & Verify Pharmacy/i }));

    // Return to Customer Storefront -> Shop C stale badge is gone and Shop G is now eligible!
    await user.click(screen.getByRole('button', { name: /Customer Storefront/i }));
    const updatedShopC = screen.getByTestId('eligible-shop-shop-c');
    expect(
      within(updatedShopC).queryByText(/Stale listing — Reconfirmation needed/i)
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('eligible-shop-shop-g')).toBeInTheDocument();
  });

  it('retains ShopProfilePanel status feedback across verification & profile saves and clears only on shop switch', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^Pharmacist Portal/i }));
    await user.click(screen.getByRole('button', { name: /Shop Profile & Verification/i }));

    // 1. Submit DGDA license verification -> retains status banner
    await user.click(
      screen.getByRole('button', { name: /Submit License for Verification/i })
    );
    const verifyStatus = screen.getByRole('status');
    expect(verifyStatus).toHaveClass('alert-success');
    expect(verifyStatus).toHaveTextContent(
      /submitted for DGDA verification review/i
    );

    // 2. Edit delivery address and save shop profile -> retains status banner
    const addressInput = screen.getByLabelText(/Published Street Address/i);
    await user.clear(addressInput);
    await user.type(addressInput, '44 Mirpur Road, Kalabagan, Dhaka');
    await user.click(
      screen.getByRole('button', { name: /Save Published Shop Profile/i })
    );

    const profileStatus = screen.getByRole('status');
    expect(profileStatus).toHaveClass('alert-success');
    expect(profileStatus).toHaveTextContent(
      /Published profile and delivery policy updated/i
    );

    // 3. Switch active shop -> clears status banner
    await user.click(screen.getByRole('button', { name: /Green Crescent Pharmacy/i }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('exposes unique accessible variant selection button names across all products when query is empty', () => {
    render(<App />);

    const napa500Btn = screen.getByRole('button', {
      name: 'Select 500mg Tablet — Napa',
    });
    const azith500Btn = screen.getByRole('button', {
      name: 'Select 500mg Tablet — Azithrocin',
    });

    expect(napa500Btn).toBeInTheDocument();
    expect(azith500Btn).toBeInTheDocument();
    expect(napa500Btn).not.toBe(azith500Btn);
  });

  it('falls back cleanly to initial state when localStorage contains a partial or invalid schema', () => {
    window.localStorage.setItem(
      'parapharma_demo_state_v1',
      JSON.stringify({
        referenceNowMs: Date.now(),
        selectedAreaId: 'area-dhanmondi',
        shops: [{}],
        batches: [],
        counterInvoices: [],
        orders: [],
      })
    );

    render(<App />);

    expect(
      screen.getByRole('heading', {
        name: /Find Verified Neighbourhood Medicines in Dhaka/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Select 500mg Tablet — Napa' })
    ).toBeInTheDocument();
  });
});

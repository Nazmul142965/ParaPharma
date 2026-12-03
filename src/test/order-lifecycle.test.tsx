import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

describe('End-to-end online order lifecycle, Pathao pilot, prescription review & decline stock release', () => {
  it('completes checkout -> pharmacist Rx/stock review -> invoice -> Pathao pilot dispatch -> completion', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Select Napa 500mg Tablet (1 Pack) and start checkout at Shop A
    await user.type(screen.getByLabelText(/Search Medicine/i), 'Napa');
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));
    const shopACard = screen.getByTestId('eligible-shop-shop-a');
    await user.click(
      within(shopACard).getByRole('button', { name: /Reserve & Checkout/i })
    );

    // 2. Verify fulfillment methods & select Simulated Pathao Rider Pilot
    expect(screen.getByText('Pickup at Pharmacy')).toBeInTheDocument();
    expect(screen.getByText('Shop-Managed Delivery')).toBeInTheDocument();
    const pathaoRadio = screen.getByRole('radio', {
      name: /Simulated 3rd-Party Rider Handoff \(Pathao Pilot — Demo Only\)/i,
    });
    await user.click(pathaoRadio);
    expect(
      screen.getByText(/Simulated Pilot Handoff — No Live Rider API/i)
    ).toBeInTheDocument();
    expect(screen.getByText('BDT 160')).toBeInTheDocument(); // 100 + 60 rider fee

    // 3. Verify staff-only privacy notice & attach optional sample prescription
    expect(
      screen.getByText(
        /Prescription details are visible only to authorized staff at the selected pharmacy/i
      )
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: /Attach sample prescription/i })
    );
    await user.type(
      screen.getByLabelText(/Note for Pharmacist/i),
      'Please verify 500mg strength'
    );

    // 4. Confirm & Reserve Stock -> lands on Order Tracking at Order Confirmed
    await user.click(
      screen.getByRole('button', { name: /Confirm & Reserve Stock/i })
    );
    expect(screen.getByText('Order PP-2001')).toBeInTheDocument();
    expect(screen.getAllByText('Order Confirmed').length).toBeGreaterThanOrEqual(1);

    // 5. Open Pharmacist Portal for Shop A and advance order through all transitions
    await user.click(
      screen.getByRole('button', {
        name: /Open Pharmacist Portal to Advance Order/i,
      })
    );
    expect(
      screen.getByText(
        /Authorized Pharmacist Workspace: Patient prescription previews are restricted to fulfilling staff/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText('sample-rx-dhaka.jpg')).toBeInTheDocument();

    // Confirm Rx & Stock
    await user.click(
      screen.getByRole('button', { name: /Confirm Rx & Stock/i })
    );
    expect(screen.getByText('Rx Reviewed by Staff')).toBeInTheDocument();

    // Pack & Issue Invoice
    await user.click(
      screen.getByRole('button', { name: /Pack & Issue Invoice/i })
    );
    expect(screen.getByText('Invoice: OINV-4001')).toBeInTheDocument();

    // Dispatch / Rider Handoff -> simulated tracking ID generated
    await user.click(
      screen.getByRole('button', { name: /Dispatch \/ Rider Handoff/i })
    );
    expect(screen.getByText('Tracking: PATHAO-SIM-2001')).toBeInTheDocument();

    // Mark Completed
    await user.click(screen.getByRole('button', { name: /Mark Completed/i }));

    // 6. Switch back to Customer Storefront -> Order Tracking shows Completed, invoice & tracking ID
    await user.click(screen.getByRole('button', { name: /Customer Storefront/i }));
    expect(screen.getByText('Invoice: OINV-4001')).toBeInTheDocument();
    expect(screen.getByText('Pathao Pilot ID: PATHAO-SIM-2001')).toBeInTheDocument();
    expect(screen.getAllByText('Completed').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Invoice OINV-4001 Issued & Packed')).toBeInTheDocument();
    expect(
      screen.getByText(/Dispatched via Pathao Pilot \(PATHAO-SIM-2001\)/i)
    ).toBeInTheDocument();
  });

  it('declines a pre-invoice reservation at Shop B and immediately releases reserved stock back to comparison', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Reserve Shop B's only pack (100 tablets)
    await user.type(screen.getByLabelText(/Search Medicine/i), 'Napa');
    await user.click(screen.getByRole('button', { name: /Select 500mg Tablet/i }));
    const shopBCard = screen.getByTestId('eligible-shop-shop-b');
    await user.click(
      within(shopBCard).getByRole('button', { name: /Reserve & Checkout/i })
    );
    await user.click(
      screen.getByRole('button', { name: /Confirm & Reserve Stock/i })
    );
    expect(screen.getByText('Order PP-2001')).toBeInTheDocument();

    // Verify Shop B is now ineligible for 1 Pack while units are held
    await user.click(screen.getByRole('button', { name: /2\. Compare Shops/i }));
    expect(screen.queryByTestId('eligible-shop-shop-b')).not.toBeInTheDocument();
    expect(screen.getByTestId('ineligible-shop-shop-b')).toBeInTheDocument();

    // Switch to Pharmacist Portal (Shop B is active) and decline order
    await user.click(screen.getByRole('button', { name: /Pharmacist Portal/i }));
    await user.type(
      screen.getByLabelText(/Decline reason for PP-2001/i),
      'Customer cancelled via phone'
    );
    await user.click(
      screen.getByRole('button', { name: /Decline & Release Stock/i })
    );
    expect(screen.getByText(/Declined & Stock Released/i)).toBeInTheDocument();

    // Verify Customer Storefront Order Tracking shows Declined & Shop B is eligible again!
    await user.click(screen.getByRole('button', { name: /Active Order: PP-2001/i }));
    expect(
      screen.getByText(/Declined — Reserved Stock Released/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /2\. Compare Shops/i }));
    const restoredShopB = screen.getByTestId('eligible-shop-shop-b');
    expect(within(restoredShopB).getByText('100 tablets')).toBeInTheDocument();
  });
});

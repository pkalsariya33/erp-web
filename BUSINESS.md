# Billing and reporting

## Getting started

1. Export a JSON backup before importing or changing a live book.
2. Open **Users** on the server you plan to keep. Create the first Admin with the server's existing `SYNC_KEY` from `.env.local` and a new password of at least 12 characters. Keep the setup key private. Before the first Admin exists, the local app allows access without a login.
3. Add individual users from **Users**. Admin manages users, settings, backups and the business profile. Accountant can enter transactions. Viewer can read and print reports and documents. The manual cash book and account editor are unavailable to Viewer.
4. Complete **Business profile**, **Parties**, **Inventory** and **Bank accounts**. Prices and unit costs are entered before GST. Enter a WhatsApp number with its country code. A ten-digit number uses India's 91 prefix.
5. Select **Sales → Tax invoice** and choose the party, items, quantity, place of supply, tax type and payment method. Review the GST type after choosing the first item. Save to open the printable copy. **PDF + WhatsApp** downloads the file and opens the party's chat. Attach the PDF and confirm the recipient before sending.

## Bookkeeping scope

- Purchase bills add stock. Tax invoices consume stock at moving average cost. Sales returns reverse the original cost and are limited to the original quantities. Retain the original opening stock and cost when updating prices.
- A cash or bank bill posts the full amount immediately. For a credit bill, record collections or payments separately against the original bill. Loan movements cover principal received and repaid. Record interest separately as an expense.
- Quotations, proforma invoices, orders and delivery challans are documents only. They do not post stock, tax or cash movements.
- Dashboard and reports combine business documents with manual cash entries. The existing cash book and ledger show manual entries. Do not re-enter a paid bill there. Manual cash entries are shown separately on the balance sheet and excluded from profit. The balance sheet covers the recorded stock, cash, bank, credit bills, GST and loans. It is a management summary.
- GST reports show recorded outward and inward amounts. GSTR-2 is an internal purchase register. Input GST is the tax on recorded bills, without eligibility checks or portal reconciliation. Review invoices, classifications and returns with your tax professional before filing. There is no filing integration.
- Use the report dropdown and select a financial year, calendar year, month, date or all periods. Cash flow also has a grouping dropdown. The balance sheet includes transactions through the end of the selected period.

## Data and access

The Next.js server must be reachable to check login status. Sessions expire in eight hours. The server needs a private, persistent writable directory. It defaults to `.local/access` and can be changed with `KHATA_ACCESS_DIR`. Preserve that directory across deployments. User accounts and sessions are separate from book backups.

Business records live in the browser's IndexedDB. Site permissions do not protect this local database from someone with direct browser or device access. Use trusted devices and separate OS/browser profiles. Sign out after use. User login alone does not transfer a book to a second browser.

For shared data, an Admin must connect each browser to the same PostgreSQL book in Settings. Sync includes business records, including contact and bank details. Use HTTPS for remote access. Check sync before switching devices. JSON exports include business data and should be kept private.

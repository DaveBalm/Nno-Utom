# NWA System Changelog

## [2026-07-30]
### Changed
- **Dashboard Refactor (`index.js`)**: Updated `sendNativeDashboard` to block unauthorized access if `merchantRaw` is missing. Populates real metrics (`totalRevenue`, `leadsClosed`, `hoursSaved`) instead of hardcoded data.
- **Cart Price Enforcement (`index.js`)**: Updated `add_to_cart` logic to forcefully fetch the exact price from the Merchant's KV catalog rather than trusting the LLM's generated price, fixing price hallucinations.
- **Strict Privacy Isolation (`index.js`)**: Injected a strict persona rule when `session.targetProduct` is present, forcing the LLM to only discuss that specific product and refuse other inquiries.
- **Payment Metrics (`index.js`)**: Updated `handleFlutterwavePayment` to increment `merchant.totalRevenue`, `leadsClosed`, and `hoursSaved` on successful checkouts.
- **Persona Updates (`index.js`)**: 
  - Overhauled the default agent prompt to act as an NWA B2B Sales Agent, restricting it to selling subscriptions.
  - Removed all Efik/Ibibio indigenous greetings from the prompt.

### Reverted (Pending)
- The B2B Sales Agent prompt rewrite inadvertently stripped the B2C Public Discovery Agent capabilities (adding to cart, finding artisans) for the default number. This will be separated logically into distinct pipelines.

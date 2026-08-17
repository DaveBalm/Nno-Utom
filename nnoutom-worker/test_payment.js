const secretKey = 'FLWSECK-43d4987af2d825326ca5bc86d9020f4d-19f94798bd4vt-X';
const waId = '2348135417227';

async function testCheckoutLink() {
  console.log('=== TEST 1: Checkout Payment Link (Consumer Order) ===');
  try {
    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + secretKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref: 'nwa-checkout-' + waId + '-' + Date.now(),
        amount: 5000,
        currency: 'NGN',
        redirect_url: 'https://nnoutom.pages.dev/',
        customer: { email: 'wa_test@nnoutom.ng', phonenumber: waId, name: 'Test Customer' },
        customizations: { title: 'Order Checkout', description: 'Test payment for Devpost demo' }
      })
    });
    const data = await res.json();
    console.log('Status:', data.status);
    console.log('Message:', data.message);
    console.log('Payment Link:', data.data && data.data.link ? data.data.link : 'NOT GENERATED');
    console.log('');
  } catch (e) { console.error('ERROR:', e.message); }
}

async function testSubscriptionLink(planName, amount, planId) {
  console.log('=== TEST: Subscription (' + planName + ' NGN ' + amount + '/mo) ===');
  try {
    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + secretKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref: 'nwa-sub-' + waId + '-' + Date.now(),
        amount: amount,
        currency: 'NGN',
        payment_plan: planId,
        redirect_url: 'https://nnoutom.pages.dev/',
        customer: { email: 'wa_test@nnoutom.ng', phonenumber: waId, name: 'Test Business Owner' },
        customizations: { title: 'NWA Subscription', description: 'AI WhatsApp Rep Subscription' }
      })
    });
    const data = await res.json();
    console.log('Status:', data.status);
    console.log('Message:', data.message);
    console.log('Payment Link:', data.data && data.data.link ? data.data.link : 'NOT GENERATED');
    console.log('');
  } catch (e) { console.error('ERROR:', e.message); }
}

async function checkPaymentPlans() {
  console.log('=== BONUS: Verifying Payment Plans on Flutterwave ===');
  try {
    const res = await fetch('https://api.flutterwave.com/v3/payment-plans', {
      headers: { Authorization: 'Bearer ' + secretKey }
    });
    const data = await res.json();
    console.log('Status:', data.status);
    if (data.data && data.data.length) {
      data.data.forEach(function(p) {
        console.log(' - Plan: ' + p.name + ' | ID: ' + p.id + ' | Amount: NGN' + p.amount + ' | Status: ' + p.status);
      });
    } else {
      console.log('Response:', JSON.stringify(data));
    }
  } catch (e) { console.error('ERROR:', e.message); }
}

(async function() {
  await testCheckoutLink();
  await testSubscriptionLink('Starter', 5000, '164533');
  await testSubscriptionLink('Growth', 12500, '164534');
  await testSubscriptionLink('Pro', 45000, '164535');
  await checkPaymentPlans();
})();

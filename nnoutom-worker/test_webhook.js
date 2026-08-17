const crypto = require('crypto');

async function testWebhook() {
  const url = 'https://nnoutom-worker.flybeta-tours.workers.dev/webhook';
  const secret = '6be0c742eaba0c0857daa7104a96843e';
  
  // Updated with the user's requested phone number (converted to international format)
  const testPhoneNumber = '2348135417227'; 

  // Simulate a standard Meta WhatsApp incoming text message payload
  const payload = {
    object: 'whatsapp_business_account',
    entry: [{
      id: '1184383261418835', // WHATSAPP_PHONE_ID
      changes: [{
        value: {
          messaging_product: 'whatsapp',
          metadata: {
            display_phone_number: '1234567890',
            phone_number_id: '1184383261418835'
          },
          contacts: [{
            profile: { name: 'Test User' },
            wa_id: testPhoneNumber
          }],
          messages: [{
            from: testPhoneNumber,
            id: 'wamid.HBgNMjM0ODEzNTQxNzIyNw==',
            timestamp: Math.floor(Date.now() / 1000).toString(),
            text: { body: 'Hello! I am testing the new secure webhook for the Devpost submission.' },
            type: 'text'
          }]
        },
        field: 'messages'
      }]
    }]
  };

  const rawBody = JSON.stringify(payload);

  // Compute the HMAC-SHA256 signature just like Meta does
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawBody);
  const signature = `sha256=${hmac.digest('hex')}`;

  console.log('🚀 Sending test payload to:', url);
  console.log('📱 Target Phone Number:', testPhoneNumber);
  console.log('🔑 Generated Signature:', signature);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': signature
      },
      body: rawBody
    });

    const responseText = await res.text();
    console.log(`\n✅ Worker Response [${res.status}]:`, responseText);
    
    if (res.status === 200) {
      console.log('🎉 Success! The worker accepted the signature and is processing the message in the background.');
    } else if (res.status === 401) {
      console.error('❌ Unauthorized: The worker rejected the signature. Check if META_APP_SECRET matches.');
    }
  } catch (err) {
    console.error('❌ Network Error:', err.message);
  }
}

testWebhook();

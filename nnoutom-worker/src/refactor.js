const fs = require('fs');
let code = fs.readFileSync('index.js', 'utf8');

// Replace dedup
code = code.replace(
  /const msgId = messages\[0\]\.id;\s+if \(msgId\) \{[\s\S]*?expirationTtl: 600 \}\);\s+\}/g,
  `const msgId = messages[0].id;
    if (msgId) {
      const { error: dedupErr } = await getSupabase(env)
        .from('processed_messages')
        .insert([{ message_id: msgId }]);
      if (dedupErr) {
        console.log(\`♻️ Dropping duplicate message: \${msgId}\`);
        return;
      }
    }`
);

// Replace session loading
code = code.replace(
  /const sessionRaw  = await env\.SESSIONS\.get\(\`session:\$\{from\}\`\);\s+const session     = sessionRaw \? JSON\.parse\(sessionRaw\) : \{\};\s+let   chatHistory = session\.chatHistory \|\| \[\];\s+let   cart        = session\.cart        \|\| \[\];/g,
  `const { data: sbSession } = await getSupabase(env)
      .from('sessions')
      .select('*')
      .eq('wa_id', from)
      .single();
    
    const session = sbSession ? {
      merchantId: sbSession.merchant_id,
      cart: typeof sbSession.cart === 'string' ? JSON.parse(sbSession.cart) : (sbSession.cart || []),
      chatHistory: typeof sbSession.chat_history === 'string' ? JSON.parse(sbSession.chat_history) : (sbSession.chat_history || [])
    } : {};
    
    let   chatHistory = session.chatHistory || [];
    let   cart        = session.cart        || [];`
);

// Replace session saving (multiple occurrences)
code = code.replace(
  /await env\.SESSIONS\.put\(\`session:\$\{from\}\`, JSON\.stringify\(session\), \{ expirationTtl: 60 \* 60 \* 24 \* 7 \}\);/g,
  `await getSupabase(env).from('sessions').upsert({
      wa_id: from,
      merchant_id: session.merchantId || null,
      cart: session.cart || [],
      chat_history: session.chatHistory || [],
      updated_at: new Date().toISOString()
    });`
);

fs.writeFileSync('index.js', code);
console.log('Refactoring complete');

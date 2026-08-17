// Cloudflare Pages Function to intercept /find/* requests and inject SEO meta tags.

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  
  // Extract slug from path (e.g., /find/plumber-in-uyo -> plumber-in-uyo)
  const pathParts = url.pathname.split('/');
  const slug = pathParts[pathParts.length - 1];
  
  // Format slug for display (e.g., "Plumber In Uyo")
  const formattedTitle = slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
    
  // Fetch the static index.html from the build
  // We fetch from the base URL so we just get the standard index.html
  const baseReq = new Request(url.origin + "/", request);
  const response = await env.ASSETS.fetch(baseReq);
  
  if (!response.ok) {
    return response;
  }

  const seoTitle = `Top ${formattedTitle} - verified contacts | Nno Utom`;
  const seoDescription = `Looking for a ${formattedTitle.replace(' In ', ' in ')}? Find verified local artisans on Nno Utom. Get direct WhatsApp contacts and hire instantly.`;
  
  const schemaLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": seoTitle,
    "description": seoDescription,
    "url": url.href
  };

  // Use HTMLRewriter to inject the dynamic SEO metadata into the static index.html
  return new HTMLRewriter()
    .on('title', {
      element(element) {
        element.setInnerContent(seoTitle);
      }
    })
    .on('meta[name="description"]', {
      element(element) {
        element.setAttribute('content', seoDescription);
      }
    })
    .on('head', {
      element(element) {
        // Inject JSON-LD Schema
        element.append(`<script type="application/ld+json">${JSON.stringify(schemaLd)}</script>`, { html: true });
        
        // Ensure proper Open Graph tags
        element.append(`<meta property="og:title" content="${seoTitle}" />`, { html: true });
        element.append(`<meta property="og:description" content="${seoDescription}" />`, { html: true });
      }
    })
    .transform(response);
}

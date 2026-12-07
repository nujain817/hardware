import Script from "next/script";

/**
 * Visitor statistics, switched on by setting these in Netlify (nothing loads without them):
 *  - NEXT_PUBLIC_GA_ID: Google Analytics 4 measurement ID, like G-XXXXXXX
 *  - NEXT_PUBLIC_CLARITY_ID: Microsoft Clarity project ID (free heatmaps and session replays)
 */
export const GA_ID = (process.env.NEXT_PUBLIC_GA_ID || "").trim();
const CLARITY_ID = (process.env.NEXT_PUBLIC_CLARITY_ID || "").trim();
const SAFE = /^[A-Za-z0-9-]+$/;

export function Analytics() {
  return (
    <>
      {GA_ID && SAFE.test(GA_ID) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {CLARITY_ID && SAFE.test(CLARITY_ID) && (
        <Script id="clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");`}
        </Script>
      )}
    </>
  );
}

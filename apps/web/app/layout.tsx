import '@uoy/tokens/src/tokens.css';
import './app.css';
import { SiteHeader } from './site-header';

export const metadata = {
  title: 'Umu Gwuanyi Oyi',
  description: 'Community heritage platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Set the theme before first paint so a member who chose dark never
            sees a flash of light. Inline and tiny on purpose: this runs on a
            cheap phone over a weak network.

            On dangerouslySetInnerHTML: the string below is a fixed literal with
            no interpolation — nothing from a user, a URL, or the database ever
            reaches it, so there is no injection surface. It must stay that way:
            if this script ever needs a value, pass it via a data-* attribute
            and read it with getAttribute rather than building the source text. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('uoy-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t)}}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}

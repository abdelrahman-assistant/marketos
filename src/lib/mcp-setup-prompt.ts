/**
 * The setup prompt a client copies from Settings > AI apps and pastes into
 * Claude, ChatGPT or Cursor. It has to match what the MCP endpoint actually
 * does today, so the facts below come from the running implementation:
 *
 * - Endpoint: /mcp (Streamable HTTP, stateless) - src/app/mcp/route.ts
 * - Auth: `Authorization: Bearer mos_...` from an OAuth access token or a
 *   personal access token minted in the same settings card.
 * - OAuth: authorization-code + PKCE (S256), dynamic client registration at
 *   /oauth/register, authorize at /oauth/authorize, token at /oauth/token,
 *   discovery at /.well-known/oauth-authorization-server and
 *   /.well-known/oauth-protected-resource (see next.config.ts rewrites).
 * - Scope: the connection acts as the signed-in user and is limited to that
 *   user's workspaces and role; consent lists read/draft/schedule, and
 *   scheduling never publishes immediately.
 * - Verify with the `list_workspaces` tool; revoke from Settings > AI apps.
 */
export const MCP_SERVER_URL = 'https://marktos.online/mcp'

export function buildMcpSetupPrompt(lang: string, serverUrl: string = MCP_SERVER_URL): string {
  if (lang === 'ar') {
    return [
      'ساعدني أوصّل التطبيق ده بحسابي في MarketOS. دي كل المعلومات اللي تحتاجها، وامشي معايا خطوة خطوة واستنى ردّي بعد كل خطوة.',
      '',
      'السيرفر: MarketOS MCP',
      `العنوان: ${serverUrl}`,
      'نوع الاتصال: Streamable HTTP (سيرفر بعيد، مش محتاج تثبيت حاجة على جهازي)',
      '',
      'طريقة الربط: MarketOS بيستخدم OAuth مع PKCE وبيقبل تسجيل العميل تلقائيًا، فمش محتاج مني Client ID ولا Secret. لما أضيف العنوان، هتفتح صفحة تسجيل الدخول بتاعة MarketOS وأنا بوافق عليها. لو التطبيق سألني أختار إزاي أسجّل العميل، اختار التسجيل التلقائي (Register automatically) مش عميل ثابت.',
      '',
      'صلاحيات الاتصال بعد الموافقة: بيتصرف باسمي، وبيوصل بس لمساحات العمل اللي أنا عضو فيها وبنفس دوري. يقدر يقرا مساحات العمل والمحتوى والمهام والتقويم والاستراتيجيات، وينشئ ويعدّل المسودات والمهام، ويجدول المنشورات (مفيش نشر فوري).',
      '',
      'لو البوست فيه صورة: ارفعها الأول بأداة upload_media (ابعتها base64)، وبعدين حط الـ url اللي رجعت في media_urls جوه create_content أو update_content، وبعد كده schedule_content. الصور بتتحول WebP وبتتصغر لـ 2048 بكسل، والحد الأقصى 10 ميجا.',
      '',
      'الخطوات حسب التطبيق:',
      '- Claude: من Customize > Connectors > زر + > Add custom connector، سمّيه MarketOS، والصق العنوان، وكمّل إعدادات المصادقة اللي هيكتشفها (Authentication: Sign in now، وOAuth client: Register automatically)، وبعدين Add.',
      '- ChatGPT: من ChatGPT Plugins > زر + > Add custom MCP server، سمّيه MarketOS، وفي Connection حط الـ Server URL، والمصادقة OAuth، ووافق على تحذير المخاطر واختار Create as a plugin، وبعدين ثبّته (Install).',
      '- Cursor: ضيف في mcp.json مدخل فيه "url" بالعنوان ده (Streamable HTTP)، أو من Customize > MCP ضيف سيرفر بعيد بنفس العنوان.',
      '',
      'مهم لو انت وكيل بيشتغل لوحده (زي Manus):',
      '- الموافقة بتحصل في المتصفح بتاعي، والتوكن بيتصدر بعد ما أخلصها. فمتقولش إن السيرفر "مش متصل" أو "مش مفعّل" قبل ما أقولك إني وافقت.',
      '- لو أول محاولة فشلت بعد الموافقة على طول، استنى شوية وجرب list_workspaces تاني مرة أو مرتين قبل ما تعتبر إن فيه مشكلة.',
      '- MarketOS بيسمح للعميل إنه يسجّل نفسه أكتر من مرة، فلو شفت تسجيلين أو طلب تسجيل دخول تاني، دي نفس الوصلة الواحدة وموافقة واحدة كفاية.',
      '',
      'لو التطبيق مش بيدعم OAuth وطلب Header بدل تسجيل الدخول: اطلب مني Personal access token من MarketOS > Settings > AI apps > Personal access token، وابعته كده: Authorization: Bearer <token>',
      '',
      'لما نخلص، نادي أداة list_workspaces وقولّي أسماء مساحات العمل اللي رجعت. لو رجعت بيانات، يبقى الاتصال شغال (ولو رجعت خطأ مصادقة مرة واحدة، جرب تاني بعد ثانيتين قبل ما تحكم). وأقدر أفصله في أي وقت من MarketOS > Settings > AI apps > Disconnect، أو أشيل الـ connector من التطبيق نفسه.',
    ].join('\n')
  }
  return [
    'Help me connect this app to my MarketOS account. Here is everything you need; guide me one step at a time and wait for me between steps.',
    '',
    'Server: MarketOS MCP',
    `URL: ${serverUrl}`,
    'Transport: Streamable HTTP (remote server, nothing to install on my machine)',
    '',
    'How the connection works: MarketOS uses OAuth with PKCE and accepts automatic client registration, so you do not need a client ID or secret from me. When I add the URL, a MarketOS sign-in page opens and I approve it. If the app asks how to register the OAuth client, choose automatic registration (Register automatically), not a fixed client ID.',
    '',
    'What the connection can do once approved: it acts as me and can only reach workspaces I am already a member of, with my own role. It can read workspaces, content, tasks, calendar and strategies, create and edit drafts and tasks, and schedule posts (nothing is published instantly).',
    '',
    'If the post needs a picture: upload it first with the upload_media tool (send the bytes as base64), then put the returned url in media_urls on create_content or update_content, and only then schedule_content. Images are converted to WebP and resized to 2048px; the limit is 10MB.',
    '',
    'Steps by app:',
    '- Claude: Customize > Connectors > the + button > Add custom connector, name it MarketOS, paste the URL, continue through the detected auth settings (Authentication: Sign in now, OAuth client: Register automatically), then Add.',
    '- ChatGPT: ChatGPT Plugins > the + button > Add custom MCP server, name it MarketOS, set Connection > Server URL to the URL above, authentication OAuth, accept the risk warning, Create as a plugin, then install it.',
    '- Cursor: add an entry to mcp.json with "url" set to the URL above (Streamable HTTP), or use Customize > MCP to add a remote server with the same URL.',
    '',
    'If you are an autonomous agent client (Manus and similar):',
    '- The approval happens in my browser, and the token is only issued after I finish it. Do not report the server as "not connected" or "not enabled" before I tell you I approved.',
    '- If your first check fails right after I approve, wait a few seconds and retry the list_workspaces call once or twice before treating it as a problem.',
    '- MarketOS lets a client register itself more than once, so if you see two registrations or a second sign-in prompt, it is the same single connection and one approval is enough.',
    '',
    'If the app cannot do OAuth and asks for a header instead: ask me for a personal access token from MarketOS > Settings > AI apps > Personal access token, and send it as: Authorization: Bearer <token>',
    '',
    'When we are done, call the list_workspaces tool and tell me the workspace names it returns. If it returns data, the connection is live (if it returns one auth error, retry after a couple of seconds before concluding anything). I can revoke it any time from MarketOS > Settings > AI apps > Disconnect, or by removing the connector in this app.',
  ].join('\n')
}

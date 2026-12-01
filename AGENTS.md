# Mini-program UI work

For changes to `miniprogram/` layout or styling:

1. Read `.agents/skills/wechat-miniprogram-design/SKILL.md` first. Check native components, navigation, tap targets, and safe areas. Treat its reference numbers as community guidance; verify platform requirements with current WeChat documentation when they affect compatibility or review.
2. Read `.agents/skills/apple-liquid-glass/SKILL.md` next. Use its review workflow for typography, grouped lists, spacing, and restrained color. Adapt its web examples to WXML and WXSS rather than copying web or iOS system controls.
3. Keep the existing business logic, routes, native navigation bar, and native TabBar unless the task explicitly changes them.
4. Add blur only to a top bar after its rendering has been checked on both iOS and Android devices. Use a solid background when blur is unsupported.

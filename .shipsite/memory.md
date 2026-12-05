# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-02 · 免注册日历的存储用 Cloudflare 自带存储（Workers KV 或 D1），不引入第三方数据库，不需要站方 API key — why: Owner picked Cloudflare storage to resolve the conditional-go's missing external condition and unblock planning; the platform already runs on Cloudflare infra (from dijiang:turn_0f660ebd7d9c4253ac80)

## Open issues
_(none yet)_

## Lessons
- 2026-12-04 · check_design 的 prose 检查按英文关键词（Primary button / Secondary button / Text input / Select / Slider）识别控件状态节；用中文小节标题（主按钮/下拉选择）会被判 components 缺失。 — why: 本站契约两次因中文标题的组件节被判 components findings，改成英文标题的 "Components (each with every state)" 后通过。 (from run_21ac6024-07b-design)

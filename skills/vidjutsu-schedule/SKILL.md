---
name: vidjutsu-schedule
description: Schedule finished VidJutsu videos to TikTok, Instagram and YouTube, spread over days at good times, with captions written for each platform, then report how they did, and run their comment automations, contacts, Instagram DM sequences and broadcasts, workflows, event and scheduled automations. Use when the person asks to post, schedule, publish or auto-post videos, plan a posting calendar, check a post's views, or automate replies, DMs and alerts. Needs the VidJutsu MCP server or CLI and a paid plan.
license: Apache-2.0
metadata:
  version: "1.4.0"
  creator: VidJutsu
---

# Schedule

Finished videos in, a posting calendar out. Posts go to the person's own
TikTok, Instagram and YouTube accounts through VidJutsu. The posting service
keeps the clock: VidJutsu has no scheduler of its own, so spreading videos
over days means a `scheduled_for` time on each post, or a queue. A post that
has gone out can't be pulled back from here, so this skill always shows the
plan and waits for the person's yes before it creates anything.

## Permissions

Over the MCP connector, posting needs the person to have allowed it on the
sign-in screen (connect accounts, publish, read comments and DMs, reply). A
call refused with 403 `missing_scope` means that permission wasn't given: tell
the person to remove the VidJutsu connector, add it again and allow it. With
an API key, the key needs the same scopes (`social_read` and `social_reply`
are opt-in).

## Defaults

| Setting | Default | Meaning |
| --- | --- | --- |
| `accounts` | every connected account | Each video goes to every account in `list_connected_accounts` with state `connected`. |
| `per_day` | 1 | Videos per account per day. |
| `start` | tomorrow | The first day of the calendar. |
| `times` | 12:00 and 18:00 | Local times to post at, in the person's time zone. Ask the zone once if you don't know it. |
| `order` | the order given, else newest render first | Which video goes out first. |
| TikTok | `privacy_level` public, comments on, `ai_generated` false | Change only when the person says. |
| YouTube | `visibility` public, title from the hook | Title up to 100 letters. |
| Instagram | `ai_generated` false | |

## Steps

1. **Find the videos.** Use the renders the person names, or the latest
   succeeded render of each project they name (`renders`, then
   `render_status` must say succeeded). A file that is already stored can go by
   its `hash`. Never post a video that hasn't finished rendering.
2. **Find the accounts.** `list_connected_accounts`. Use the ones with state
   `connected`.
   - None connected: `connect_account {platform}` and give the person `url`
     (or `handoff_url` to scan with a phone). The links last about 30 minutes,
     so get a new one each time. When they're done the account shows in
     `list_connected_accounts`.
   - `needs_reconnect` or `disconnected_unpaid` (`reconnectable` true):
     `connect_account {connected_account_id}` brings it back as the same
     account, with its posts and stats. `list_connected_accounts {links: true}`
     returns the reconnect links right away.
   - `parked`: the subscription is past due. The account stays connected and
     nothing is published to it until the subscription is paid; then its
     scheduled posts that came due meanwhile publish at once.
   - On the trial, `connect_account` answers 402 `upgrade_required`: posting
     needs a paid plan. Give the person `upgrade_url` and stop.
3. **Write the captions.** Read each video's words (`timeline_words` on its
   project, or `media_transcript`). Write the `content` for each post from what
   is actually said, in the speaker's voice. An account can have its own
   `custom_content`, so write one per platform:
   - TikTok and Instagram: the hook in the first line, under 150 letters
     before any hashtags, 3 to 5 specific hashtags at most.
   - YouTube Shorts: a title of up to 100 letters that names the payoff, and a
     short description.
   - Don't promise what the video doesn't show. Don't invent facts, numbers or
     quotes.
4. **Lay out the calendar.** Spread the videos over days at the default
   times. Never stack two posts to the same account within 3 hours. Show the
   person the plan as a short table: date and time (in their zone), video,
   accounts, and the content. Ask once: "Schedule these?"
   - To use a queue instead, `create_queue {name, timezone, slots}` (each slot
     a `day_of_week` 0 to 6 and a `time` as HH:mm), then show the person the
     times with `preview_queue_slots`. `list_queues` shows the ones they have.
5. **Create on yes.** For each post: `create_post {media, accounts, content,
   scheduled_for, idempotency_key}`.
   - `media` is `{job_id}` of the render, or `{hash}` of a stored file.
   - `accounts` holds each connected account id, or `{id, platform_options,
     custom_content}` where the platform needs them (YouTube always needs
     `title` and `visibility` in `platform_options`).
   - `scheduled_for` is ISO 8601 with a zone, such as
     `2026-12-01T18:00:00-05:00`. Instead of it, `publish_now: true` publishes
     at once (ask first), `queued_from_profile: true` takes the next free slot
     of the default queue (or of `queue_id`), and `is_draft: true` saves it
     without a time. With none of them the post is saved as a draft.
   - `requires_approval: true` (with `scheduled_for`) saves the post as
     `pending_approval` until the owner approves it in the web app. Agents
     can't approve it. Use it only when the person asks.
   - `idempotency_key` is `<project>-<platform list>-<date>`. Send the same
     key when you retry so it is created once.
   - A post comes back `draft`, `scheduled` or `pending_approval`, or
     `publishing` when it is due now. Say which.
6. **Confirm.** `list_posts {status: "scheduled"}` and give the person the
   calendar as it now stands, with each post's id.

## Changing the plan

- Move one: `update_post {post_id, scheduled_for}`. Send at most one of
  `scheduled_for`, `publish_now`, `queued_from_profile` and `is_draft`;
  `is_draft: true` takes a scheduled post off the clock.
- Drop one: `delete_post`. It stays in `list_posts` with status `cancelled`.
  A post that already went out stays up and can't be deleted here; the person
  deletes it on the platform.
- Draft, scheduled, failed and partial posts can change. One waiting for
  approval, publishing or published can't.
- `disconnect_account` stops anything more going to an account; its posts stay
  in `list_posts`. Connect it again with `connect_account`.

## After posting

`get_post` shows each account's status and the live `url` once it's
published; on `failed` or `partial`, report the `error` per account as it
reads. Statuses are draft, pending_approval, scheduled, publishing,
published, partial, failed and cancelled. `get_post_metrics` gives views,
likes, comments, shares, saves, impressions and reach per account, as the
posting service last synced them from the platform (`last_synced_at`,
`sync_status`); a value is null where the platform doesn't report it, and
it's empty until the post is published. `get_account_metrics` gives an
account's numbers over time, and `get_account_insights` who follows or
watches it. When asked how posts did, list them with their views side by
side, best first, and say what the top ones have in common (hook, length,
time). Report the numbers you read, never a score.

## Comments and messages

- `list_posts_with_comments`, then `list_comments {post_id}`, and
  `reply_to_comment {post_id, comment_id, text}`.
- `list_conversations`, `list_messages {conversation_id}` and
  `send_message {conversation_id, text}` work on an existing conversation
  (Instagram professional or eligible TikTok Business accounts; YouTube has no
  direct messages). They can't start one.
- Automatic answers to comments (a DM with a link, or a public reply) are
  comment automations, below.

## Comment automations

`create_comment_automation` answers comments on an account by itself. It takes
one whole definition, with these top-level fields (the objects inside them keep
camelCase names):

- `name`, and `status`: `active` or `paused`.
- `trigger`: `{type, filter, entry, postId?}`. `type` is `comment.keyword` (a
  comment on a post or reel), or on Instagram `comment.live`, `story.reply` or
  `story.mention`. `filter` is `{left: {}, op: "matches_text", right:
  {keywords, mode: contains | word | exact, exclude?, typoTolerance?}}`; no
  keywords matches every comment. `entry` lists the graph node ids a run starts
  at. `postId` is one of your published posts (`get_post` says published): the
  automation then answers that post only; leave it out for every post.
- `graph`: `{nodes: [{id, type, config}], edges: [{source, target,
  sourceHandle?}]}`. Node ids are fixed: `like`, `hide`, `reply` (the public
  reply), `delay`, `dm`, `audience`, `gate`, `decline`, `gate_wait`,
  `gate_check`, `nudge`, `nudge_end`. TikTok, Threads, LinkedIn and YouTube have
  only `delay` and `reply`. A graph the account cannot hold is refused, naming
  the nodes and edges.
- `limits`: `{repeat: {mode: once | every_comment, cooldownHours?},
  sameTextDedupeHours?}`.
- Optional: `or_triggers` (`[{type: "dm.keyword", filter, entry}]` also starts
  it from a DM with the same keywords) and `contact_gate` (Instagram and
  Facebook: `{field: email | phone | either, message}` asks for an email or
  phone number before the DM; `null` turns it off).

The profile and account are the connected account in the URL: never send
`profileId` or `accountId`. Do not send the old flat fields (`dm_message`,
`keywords`, `comment_reply`, `match_mode`, `is_active`, `post_id`, ...); they are
refused.

Worked example, an Instagram comment with the word "link" sends the link by DM:

```json
{
  "name": "Send the link",
  "status": "active",
  "trigger": {
    "type": "comment.keyword",
    "filter": { "left": {}, "op": "matches_text", "right": { "keywords": ["link"], "mode": "word", "typoTolerance": true } },
    "entry": ["dm"]
  },
  "graph": {
    "nodes": [
      { "id": "dm", "type": "messages.send", "config": { "via": "trigger", "text": "Here it is: https://example.com/guide" } },
      { "id": "reply", "type": "comments.reply", "config": { "text": "Sent, check your DMs!" } }
    ],
    "edges": [{ "source": "dm", "target": "reply", "sourceHandle": "sent" }]
  },
  "limits": { "repeat": { "mode": "once" } }
}
```

TikTok and YouTube have no DMs, so a public reply is all there is: the graph
holds only a `reply` node (and optionally a `delay` before it).

```json
{
  "name": "Reply to link questions",
  "status": "active",
  "trigger": {
    "type": "comment.keyword",
    "filter": { "left": {}, "op": "matches_text", "right": { "keywords": ["link"], "mode": "contains" } },
    "entry": ["reply"]
  },
  "graph": { "nodes": [{ "id": "reply", "type": "comments.reply", "config": { "text": "It is in my bio." } }], "edges": [] },
  "limits": { "repeat": { "mode": "once" } }
}
```

Managing one:

- `list_comment_automations` shows every automation on the account, including
  ones made outside VidJutsu, each with `id`, `name`, `status` (`active`,
  `paused` or `draft`), `version`, `trigger` and `limits`, but not the graph.
  `get_comment_automation` returns the whole definition. The easiest way to
  write or change a graph is to read one and edit it.
- `update_comment_automation` takes only the top-level fields to change, and
  each one replaces that whole field: send the complete `trigger` or `graph`,
  not a piece. Pass `if_match` (the `version` you read) so a newer save is not
  overwritten; a stale one answers 409, so read again.
- `activate_comment_automation` switches it on and answers comments from then
  on. `rewind: {enabled: true, windowHours?: 1 to 168}` (24 hours by default)
  also answers the comments left before, up to the last 7 days.
  `pause_comment_automation` takes nothing and switches it off; comments made
  while it is off are never answered later. `delete_comment_automation`
  removes it.
- Show the person the keywords, the DM and the reply before creating one.

### What it did

- `list_automation_runs {connected_account_id, automation_id, status?, limit?,
  cursor?}` lists its runs, newest first, one per comment it handled. `status` is
  `live`, `paused`, `completed` (the DM went out), `exited` (stopped early, see
  `exit_reason`) or `failed` (see `error`). Each run's `comment` says whether the
  DM was `sent`, `failed`, `skipped` or `gated`, and why. `next_cursor` goes back
  as `cursor`.
- `get_automation_run {..., run_id}` adds the trace of steps, and
  `list_automation_run_events` the events of that run, oldest first, kept 90 days.

## Contacts

Contacts are the people who commented or wrote to the person's accounts. Every
call sees only their own.

- `list_contacts {search?, tags?, is_subscribed?, platform?,
  connected_account_id?, limit?, cursor?}`, `get_contact`, `list_contact_channels`
  and `list_contact_tags` read them. `create_contact {name, email?, tags?,
  custom_fields?, channel?}`, `update_contact` (send only what changes; `tags`
  replaces the list; `null` clears `email`, `company`, `avatar_url` and `notes`)
  and `delete_contact` change them.
- Custom fields: `list_contact_fields`, `create_contact_field {name, type: text |
  number | date | boolean | select, slug?, options?}`, `update_contact_field`,
  `delete_contact_field`. A contact's `custom_fields` are keyed by slug.
- `create_contact_import {contacts, connected_account_id?}` takes 1 to 1000 at a
  time and answers a job: read it with `get_job {job_id}` (or `get_contact_job`)
  until `status` is `succeeded` or `failed`.
- Opt-outs for SMS and iMessage numbers: `list_contact_opt_outs`,
  `create_contact_opt_out {connected_account_id, contact}`,
  `delete_contact_opt_out`. Never message a contact who has opted out or is not
  `is_subscribed`.

## Instagram DM sequences

A sequence messages an enrolled contact over time from one Instagram account.

- `create_sequence {connected_account_id, name, status?, steps, limits?}`:
  `steps` is a list of `{type: "messages.send", after, message: {text?,
  attachments?}}`, where `after` is the wait after the previous step (the first,
  after enrollment) as `"0m"`, `"90m"` or `"1d"`. `limits: {stopOn: ["reply",
  "unsubscribe"]}` ends an enrollment early (both when left out). The account
  cannot change once saved. Start as `draft`; steps change only while it is a
  draft or paused.
- `list_sequences`, `get_sequence`, `update_sequence` (pass `if_match`),
  `delete_sequence`, `activate_sequence` (needs a step), `pause_sequence`.
- `create_sequence_enrollment {sequence_id, contact_ids}` enrolls the person's
  contacts and answers a job (`get_job`); the result lists any that failed
  (`no_subscribed_channel`, `already_enrolled`, `unsubscribed`).
  `delete_sequence_enrollment {sequence_id, contact_id}` takes one out.
- `list_sequence_runs` (one run per enrolled contact, same `status` values as
  above), `get_sequence_run`, `list_sequence_run_events`.

## Instagram broadcasts

A broadcast is one DM to many contacts. It really messages people, so show the
person the account, the message and how many recipients, and **confirm with them
before `send_broadcast`, `create_broadcast` with `send: true`, or
`schedule_broadcast`**. It cannot be taken back once sending.

- `create_broadcast {connected_account_id, name, message: {text?, attachments?,
  messageTag?}, recipients?: {contact_ids}}` makes a draft. Only `send: true`
  (now) or `scheduled_at` (ISO 8601) sends it; leave both out and stay a draft.
- `add_broadcast_recipients {broadcast_id, contact_ids}` (up to 1000) or
  `create_broadcast_recipient_import` (up to 5000, a job) add recipients.
  `update_broadcast` changes an unsent one; `delete_broadcast` removes it.
- `schedule_broadcast {broadcast_id, scheduled_at}` sets a time; `cancel_broadcast`
  stops a scheduled or sending one before the rest goes out. `send_broadcast`
  sends now and answers a job: read it with `get_job`.
- `list_broadcasts {status?}`, `get_broadcast` and `list_broadcast_recipients
  {status?}` show the outcome per person (`sent`, `delivered`, `read`, `failed`,
  `skipped`, with the reason).

## Workflows, event automations and scheduled automations

Agents create and edit these through the API or MCP; the web app only shows them
(the list, a read-only view and the runs) with activate, pause and delete. So
write them here, and tell the person to look in the app to see what was made.

- A **workflow** (`create_workflow`) is a graph of steps `{nodes, edges}` on one
  connected account, started by a trigger (an inbound message, an API call, a
  comment, a story mention, a lead). `{connected_account_id, name, description?,
  status?, trigger?, graph}`; `draft` (the default) can be activated once the
  graph is complete. `list_workflow_versions`, `get_workflow_version` and
  `restore_workflow_version {workflow_id, version}` go back to an earlier save.
- An **event automation** (`create_event_automation`) runs when something happens
  on the person's accounts (a post fails, an account disconnects, a message
  arrives): `{name, trigger: {type, filter?}, steps, connected_account_ids?,
  limits?}`. Steps are `notify.send`, `messages.send`, `workflows.start`,
  `sequences.enroll` or `webhook.call`; they may be empty, to only record events.
- A **scheduled automation** (`create_scheduled_automation`) checks recent posts on
  a schedule and notifies about matches: `{name, trigger: {type: "schedule",
  every: 15m | 30m | 1h | 3h | 6h | 12h | 1d}, subjects?: {publishedWithin: 1d to
  30d}, filter?, steps: [{type: "notify.send"}]}`. Boosting with ads is not
  available.
- Each kind has `list_`, `get_`, `update_` (top-level fields, each replaces that
  field whole; pass `if_match`), `delete_`, `activate_` and `pause_`, plus
  `list_<kind>_runs`, `get_<kind>_run`, `list_<kind>_run_events`. Read one with
  `get_` and edit it rather than writing from nothing. Kinds are `workflow`,
  `event_automation` and `scheduled_automation`.
- Try before switching on: `get_<kind>_dry_run_sample` gives an example, and
  `create_<kind>_dry_run {event?, subject_id?}` answers what it would do
  (`wouldRun`, `matched`, `plannedSteps`). Nothing is sent or changed.
  `preview_event_automation` and `preview_scheduled_automation` show what would
  match right now.
- Show the person the trigger and what it will do before activating one that
  messages people.

## Templates

`list_automation_templates` and `get_automation_template` (its `inputs` and what
it makes) show the ready-made ones. `install_automation_template {template_id,
inputs?, targets?, status?}` makes them, paused unless `status: "active"`; an input
that names an account takes the person's `connected_account_id`. Templates that
need ad accounts, lead forms or CRM connections are refused.

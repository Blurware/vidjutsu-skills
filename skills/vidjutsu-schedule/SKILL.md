---
name: vidjutsu-schedule
description: Schedule finished VidJutsu videos to TikTok, Instagram and YouTube, spread over days at good times, with captions written for each platform, then report how they did. Use when the person asks to post, schedule, publish or auto-post videos, plan a posting calendar, or check a post's views. Needs the VidJutsu MCP server or CLI and a paid plan.
license: Apache-2.0
metadata:
  version: "1.1.0"
  creator: VidJutsu
---

# Schedule

Finished videos in, a posting calendar out. Posts go to the person's own
TikTok, Instagram and YouTube accounts through VidJutsu. The posting service
keeps the clock: VidJutsu has no scheduler of its own, so spreading videos
over days means a `scheduled_for` time on each post, or a queue. A post that
has gone out can't be pulled back from here, so this skill always shows the
plan and waits for the person's yes before it creates anything.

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
- `create_comment_automation` answers comments on an account by itself, with
  `activate_comment_automation`, `pause_comment_automation`,
  `list_comment_automations`, `get_comment_automation`,
  `update_comment_automation` and `delete_comment_automation`. Show the person
  the keywords and replies before creating one.

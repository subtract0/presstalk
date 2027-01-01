# Privacy

PressTalk's pitch is that your voice stays on your Mac. This page says exactly
what that means, including the parts where the network is involved, because a
privacy promise with an asterisk you find later is worse than no promise.

Purchase-service disclosures updated on 2026-10-27 against the current
implementation. The purchase service is live; the Mac app's dictation remains
local.

## The short version

> Dictation runs on your Mac. PressTalk does not upload your recordings or your
> dictated text. Parakeet Ultra comes with the app. After setup, dictation
> works offline.

## What happens to your data

| Data | Where it lives | Does it leave your Mac? |
|---|---|---|
| Your voice while you hold the key | Memory only, discarded when the dictation finishes | No |
| The transcript | Pasted into the app you were using, and kept in memory for the "Recent Dictations" menu | No |
| Recent Dictations (last 5) | Memory only. Gone after 15 minutes, on quit, or via "Forget These" | No |
| The clipboard | Every dictation passes through the normal macOS clipboard on its way into the app, then the previous contents are put back about a second later | While it is on the clipboard it follows macOS clipboard behaviour, including Universal Clipboard if you have Handoff on |
| Trace log (`~/Library/Logs/presstalk_trace.log`) | Your Mac. Transcripts are redacted to a length, a word count, and a short digest. Rotates at 8 MB | No, unless you attach it to a support email yourself |
| Diagnostics export | A file you choose to create | Only if you send it |
| Parakeet Ultra | Included inside PressTalk.app | No separate model request |
| App update checks and downloads (0.1.26 onward) | PressTalk's update feed and GitHub release hosting | Ordinary HTTPS requests reveal your IP address and app/user-agent metadata to the hosting providers; no recordings, transcripts or licence keys are sent |
| Licence key | Purchase service and your Mac, checked locally after import | Delivered through your receipt, email or licence file. The app does not upload it or contact an activation server |
| Purchase email and order identifiers | Payment processor and purchase service | Used to verify payment, deliver the licence and recover the same licence later |

### Correction suggestions in PressTalk 0.1.32

**Ask to remember words I correct after dictation** starts enabled. Turn it
off in Settings to disable the checks. The separate technical vocabulary
switch only affects text processing on this Mac.

With automatic paste and existing Accessibility permission, PressTalk checks
the field type, selection and character count before insertion. It verifies
the inserted range against the dictation in the same field. For up to 30
seconds it can check that range again after an edit, adjusting for the change
in length. This uses text change notifications and range requests. The
correction feature never requests the entire document or records keystrokes.
It skips secure fields, unsupported apps and insertions over 4,096 UTF-16
units. A focus change, another dictation, sleep or **Forget These** ends
the check.

The suggestion stays in memory. Selecting **Remember** rechecks the edit
and saves only the recognized phrase and preferred spelling in local
Personal Vocabulary. You can edit or remove that rule in Settings. Declining
or ignoring a suggestion saves nothing. Corrections are never sent to a
service or used to train the speech model.

### About the clipboard, specifically

PressTalk pastes by putting the text on the clipboard and sending Cmd-V. That is
how nearly every dictation and text-expansion tool on macOS works, and it means
your dictated text is briefly on the clipboard even on the normal path.

An earlier version of this page said the clipboard was only used when PressTalk
could not paste. That was wrong, and with Handoff enabled it was wrong in a way
that mattered: dictated text could reach your other Apple devices. PressTalk now
restores whatever you had on the clipboard about a second after pasting, and
leaves it alone if you copied something else in the meantime.

If that still bothers you, turn Handoff off in System Settings → General →
AirDrop & Handoff.

## What PressTalk connects to

Standard dictation uses the included model. App updates and optional models can use the network.

- **huggingface.co** — provides files for the optional second-pass model if enabled. Hugging Face sees a download request
  and your IP address, the same as any file download.
- **presstalk.app and GitHub release hosting** — checks the signed update feed
  and downloads signed app updates. Automatic checks and downloads are enabled
  by default in 0.1.26 and later. Turn either off in PressTalk Settings. Sparkle's
  system profiling is disabled; the app adds no device identifier or licence key
  to these requests. Hosts receive normal connection and user-agent metadata.
  Updates install when PressTalk quits, after any dictation and clipboard
  restoration finish. Dictation and licence verification continue to work
  offline when checks or downloads are unavailable.
- There is no analytics service, crash reporter, telemetry endpoint or recurring
  licence check. Buying or recovering a licence opens the purchase website in
  your browser; that website has the separate data flow described below.

Set `PRESSTALK_LOG_TRANSCRIPTS=1` and PressTalk writes transcripts to its log
verbatim instead of redacting them. That is for debugging your own recognition
problems. It is off by default and it stays on your Mac either way.

## The exceptions, stated plainly

**The optional second-pass model.** PressTalk can run a second, larger model over
low-confidence results to improve them. It is a separate ~620 MB download, it is
not fetched unless you ask for it, and it also runs locally.

**Assistant mode is not dictation mode.** PressTalk ships in dictation mode: hold,
speak, release, paste. It also contains an experimental assistant mode which, if
you turn it on, sends your transcript to an endpoint you configure. That mode is
off by default. Setting `JARVISTAP_AGENT_MODE=agent` sends the transcript to
the assistant endpoint. The separate `codex-confirm-execute` mode sends it
to the configured Codex tool and saves up to 60 conversation turns and the
pending command in a local conversation-memory file. Assistant replies and
some debugging details may appear verbatim in local logs and diagnostics.
Empty or unrecognized mode values select local dictation.

**Buying is not anonymous.** Stripe processes the payment. The purchase service
reads the payment status, purchased item and checkout email address. It stores
the order identifiers, that email address, the signed licence and delivery
status so it can deliver and recover the same licence. Card numbers are not
received by the purchase service or the Mac app. No recording or dictated text
is involved in buying or recovery.

The purchase service uses Cloudflare Workers and D1 for hosting and order
storage, and Resend for licence emails. Resend receives the recipient address
and receipt contents, including the licence attachment. Email open and click
tracking are disabled. Recovery requests use hashed email and network-address
values to limit repeated requests; the service sends only to the original
checkout address. Order and licence records are retained for future recovery.

Receipt links and licence files are private: anyone you give them to can obtain
the licence. Receipt pages do not use analytics or tracking pixels, are marked
not to be cached, and suppress outgoing referrers. The Mac verifies the licence
locally after import; it does not require a purchase-service connection to keep
dictating.

**Advertising links.** Some links contain a public campaign and banner label.
The website carries accepted labels through its navigation URLs, without
cookies, browser storage, tracking pixels or background analytics requests.
The purchase service can attach that shared label to Stripe Checkout so paid
orders can be associated with an advertisement. Everyone using the same banner
has the same label; it is not a unique visitor or device identifier. Arbitrary
URL parameters, customer details and receipt credentials are not forwarded.
This does not add any analytics to the Mac app or measure what you dictate.
Purchases reached later through an untagged link may not be attributable to an
advertisement.

**Where the text ends up is the other app's business.** PressTalk pastes into
whatever you are using. What Notion or Mail or your terminal then does with those
words follows their behaviour, not ours.

## What we do not claim

No compliance certifications of any kind. No claim of suitability for clinical,
legal, or financial record-keeping. No security audit has been performed. If your
work requires a formal assessment, PressTalk has not had one.

## Checking for yourself

- Turn off Wi-Fi after setup and dictate. It works.
- Search `Sources/` for `URLSession` and `https://` to inspect app connections;
  inspect `commerce/` separately for purchase and email processing.
- Little Snitch or `lsof -i -P | grep PressTalk` will show you the connections.

Historical source and current public release documents remain at
<https://github.com/subtract0/presstalk>. Current development is private; the
historical source does not represent every later binary release. Network
monitoring can verify which hosts your installed app contacts.

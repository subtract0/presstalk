# Support

PressTalk is built by one developer. Support may be handled by the project's
operator, who identifies their role when replying.

Your purchase confirmation includes an activation button and a downloadable
licence file. Double-click the file to activate PressTalk. Keep a copy; your
licence works offline and has no expiry. If you need it again, use
[licence recovery](https://presstalk-licenses.presstalk.workers.dev/recover)
with the email address you used at checkout. For purchase or refund questions,
contact **help@presstalk.app**. The advertised 14-day refund promise applies.

## Getting help

Email **help@presstalk.app** with:

1. Your Mac model and macOS version (Apple menu → About This Mac)
2. How you installed: Homebrew or direct download
3. Which trigger key you use
4. What you expected and what happened
5. A diagnostics export, if you can: menu bar → Settings → **Export Diagnostics**

The diagnostics file contains your permission states, signing identity, audio
device, and app version. Transcripts are redacted before they reach the log, so
it does not contain what you dictated. Read it before you send it if you like;
it is plain text.

## The problems people hit first

**How do I install the download?**
Open the DMG and double-click PressTalk. Choose **Install and Open**, or
**Update and Open** if it is already installed. PressTalk shows the exact
destination and reuses a verified existing installation. When installation
finishes, eject the installer disk. Your settings and licence are retained. The app includes Parakeet Ultra.

**How do updates work?**
Versions 0.1.25 and earlier need one installation of the current download.
Use the **Update and Open** step above. From 0.1.26, PressTalk can check
for and download signed updates automatically. Change either option in Settings.
Updates wait for dictation and clipboard restoration to finish. An unfinished
Learn word form is kept open until you save or cancel it.

**Can I dictate without holding the key?**
Press Fn + Space to start hands-free recording and press it again to finish.
You can change or disable the hands-free shortcut in Settings.

**Can PressTalk leave out “uh” and “ähm”?**
From 0.1.26, clear vocal hesitations are removed automatically in ordinary
dictation. Meaningful words such as German “um,” acknowledgements such as
“uh-huh,” quoted words, addresses and saved vocabulary phrases are preserved.
A recording containing only clear hesitations inserts nothing and finishes quietly.
English “um” is removed when the remaining speech is confidently English;
ambiguous short phrases and meaningful German “um” are preserved.

**Does selecting one vocabulary rule turn off the others?**
Every saved correction is applied. From 0.1.28, Personal Vocabulary shows the full collection in a two-column list. Selecting a row chooses which rule to edit or remove. Add spelling appends another entry; enter multiple recognized phrases on separate lines to give one spelling several aliases. Existing entries are retained.

**How can I teach PressTalk a spelling?**
From 0.1.31, click the menu bar icon and choose **Learn word…**. Click **Record word**, wait until it says to speak, say the word or short name, then click **Stop**. Check what PressTalk heard, enter the **Correct spelling**, and click **Save word**. The correction stays in Personal Vocabulary after restarting or updating the app.

Use **Record again** before saving to add another way the same word is recognized. An existing conflicting spelling is replaced only after confirmation; unrelated entries are kept. Cancel saves nothing. Recordings stay in memory and are discarded. This saves exact phrase corrections rather than training or changing the speech model; another recognition variant can be added with another recording.

**Can spoken numbers be written as digits?**
Enable **Write numbers as digits** in Settings (off by default). Clear English and German number phrases become digits, for example “ninety nine problems” → “99 problems” and “zweiundzwanzig” → “22”. Disable it to keep the recognizer’s original number formatting. Existing digits, quoted text and saved Personal Vocabulary stay literal. Ambiguous digit sequences and unsupported forms can remain words; this does not infer phone numbers or format dates.

**Email addresses contain “at” or “dot.”**
From 0.1.26, clear English/German address phrases are formatted automatically,
including “hello at example dot com.” Ambiguous or unsupported phrases can stay
unchanged. Check important addresses before sending them.

**"PressTalk cannot be opened because the developer cannot be verified."**
The current public release is signed with Alexander Monas's Developer ID and
carries a stapled notarization ticket. macOS may still ask you to confirm that
you want to open an app downloaded from the internet. A damaged-app or
unverified-developer warning is different: check that you downloaded the current
[official release](https://github.com/subtract0/presstalk/releases/latest),
and contact support with the exact message before proceeding. See
[Apple's explanation of these prompts](https://support.apple.com/en-us/102445).

**I hold the key and nothing happens.**
Open **Run Setup Check** from PressTalk's menu bar menu or Settings. Follow the
highlighted step. You can choose your shortcut directly at the top of setup.
If Fn / Globe does nothing on your keyboard, try Option + Space or F5 there.
Fn / Globe needs Accessibility to detect and suppress the key,
and recording needs Microphone access. Other shortcuts may also need Input
Monitoring; the setup check identifies the permission needed for your shortcut.
If macOS already shows PressTalk as enabled and the app still cannot use it,
quit and reopen the app. If the check still disagrees, export diagnostics and
email them instead of repeatedly toggling permissions.

**Text goes to the clipboard instead of the app.**
Accessibility permission is missing, or the target app does not accept programmatic
insertion (secure password fields never do). PressTalk copies instead of losing
your words. The menu bar's **Recent Dictations** has the last few if you need one
back.

**Can PressTalk remember my edits?**
After automatic insertion, change a single word in a supported field.
Choose **Remember** if the suggested spelling is right. You can edit or
remove the rule in Personal Vocabulary. In Settings turn off **Ask to
remember words I correct after dictation** to disable local checks.
**Correct English technical terms** has a separate switch. Personal
spellings take priority. See [privacy](PRIVACY.md) for details.

**The first dictation takes a while.**
The first launch prepares Parakeet Ultra for this Mac. Wait for the model to show Ready. If files are missing, download a fresh signed app.

**The first AirPods recording asks me to try again.**
This is a known issue after connecting AirPods. Release the key, wait a moment,
then dictate again. PressTalk inserts nothing from the interrupted recording.
If retries also fail, export diagnostics and contact support. The current
release includes clearer retry guidance and diagnostics; the underlying
transition issue is still under investigation.

**German words come out wrong.**
Some are fixable and some are not yet. PressTalk carries a German vocabulary
repair pass for brand names, technical terms, and compounds. Use **Learn word…**
for a spelling you want to keep. Saved personal phrases take priority over the
automatic German repair.

## Refunds

**14 days, no argument.** Email and say you want a refund. You do not have to
explain, and you will not be talked out of it. One optional question about what
went wrong, which you can ignore.

This is not generosity, it is self-interest: a refund costs less than someone
feeling stuck with software that did not work for them.

## Response times

Best effort, usually within a day or two. There is no guaranteed response time
and no support contract. If that is not enough for your situation, do not buy
this yet.

## What is not supported

- Intel Macs. Apple Silicon only.
- Anything before macOS 14.
- The experimental assistant mode. It exists in the source, it is off by default,
  and you are on your own with it.
- Deployment across a managed fleet. No documented path for that yet.

# Invoice-Text-Enhancer

# Invoice Helper

A terminal tool that converts rough daily notes into polished, customer-friendly invoice text.

---

## Features

- Rewrite technical or internal notes into invoice-ready text
- Save personal settings with a first-time setup flow
- Choose preferred:
  - language
  - style
  - format
  - number of alternatives
  - clipboard behavior
  - time estimation
- Automatic duplicate removal
- Optional time estimation per task
- Optional total-hour distribution
- Read notes directly from a file
- JSON output support

---

## Install

```bash
npm install
cp .env.example .env
```

Then add your API key to `.env`:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-5-mini
```

---

## Getting started

### 1. Run setup once

```bash
invoice-text --setup
```

The setup will ask you what you want to use by default, for example:

- Swedish or English
- short, standard, or polished
- paragraph, bullets, or json
- time estimation on or off
- total hours
- clipboard copy on or off

Your settings are saved locally on your computer.

---

### 2. Run the program normally

```bash
invoice-text
```

Then:

1. Paste what you worked on
2. Press `ENTER` on an empty line when finished

That’s it.

---

## How settings work

The program uses settings in this order:

1. command flags you type now
2. your saved settings from setup
3. built-in defaults

That means:

- `invoice-text` uses your saved setup
- `invoice-text --language sv` temporarily overrides your saved language for that run only

---

## First-time setup example

```bash
invoice-text --setup
```

Example answers:

```text
Language (sv/en) [en]: sv
Style (short/standard/polished) [standard]: standard
Format (paragraph/bullets/json) [paragraph]: bullets
Number of alternatives (1-5) [1]: 3
Estimate time automatically? (y/n) [n]: y
Distribute to total hours? Enter number or leave blank: 8
Copy result to clipboard automatically? (y/n) [n]: y
```

After setup, the tool will save those settings and use them automatically.

---

## Show your saved settings

```bash
invoice-text --show-settings
```

---

## Reset your saved settings

```bash
invoice-text --reset-settings
```

---

## Run

### Normal use

```bash
invoice-text
```

### Read notes from file

```bash
invoice-text --file ./notes.txt
```

### Override saved settings for one run

```bash
invoice-text --language en --style polished --format bullets
```

---

## Examples

### Standard run

```bash
invoice-text
```

### English polished bullets with 3 alternatives

```bash
invoice-text --language en --style polished --format bullets --alts 3
```

### Estimate time and distribute to 8 hours

```bash
invoice-text --estimate-time --total-hours 8
```

### Copy output to clipboard

```bash
invoice-text --clipboard
```

### Read notes from file

```bash
invoice-text --file ./notes.txt
```

### Output JSON

```bash
invoice-text --format json --estimate-time --total-hours 8
```

---

## Supported flags

- `--language sv|en`
- `--style short|standard|polished`
- `--format paragraph|bullets|json`
- `--alts 1|2|3|4|5`
- `--clipboard`
- `--estimate-time`
- `--total-hours 8`
- `--file ./notes.txt`
- `--setup`
- `--show-settings`
- `--reset-settings`
- `--help`

---

## Input example

Paste notes like this:

```text
Worked on product publishing in Dabas through Qvanti Supplier
Updated deposit handling for articles
Meeting with Customer Success team
Continued final mapping work and added XPath to fields
Discussion about future article and SKU structure
```

You do not need special formatting.

---

## Time parsing

The tool can detect explicit times in notes, for example:

```text
[1.5h] Continued final mapping...
Customer meeting (30m)
1h - Fixed deposit code logic
```

If no time is provided, the tool can estimate based on the content and optionally distribute to a full workday using:

```bash
--total-hours
```

---

## Tips for best results

For more accurate time tracking, write notes like:

```text
[2h] Final mapping and XPath updates
[30m] Customer Success meeting
[1.5h] SKU structure planning
```

---

## Recommended workflow for team members

### Option 1: easiest for most people

Run setup once:

```bash
invoice-text --setup
```

Then use:

```bash
invoice-text
```

### Option 2: override settings temporarily

If you normally use saved settings but want something different for one run:

```bash
invoice-text --language en --style polished
```

---

## Notes

- The tool removes duplicate entries automatically
- It avoids exaggeration and does not invent work
- Time estimation is approximate unless durations are explicitly provided
- Settings are saved locally per user on their own computer

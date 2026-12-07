![](https://img.shields.io/badge/Foundry-v13-informational)
![](https://img.shields.io/badge/Foundry-v14-informational)
![Latest Release Download Count](https://img.shields.io/github/downloads/jconabree/foundry-getting-lost/module.zip)


# FoundryVTT Module - Getting Lost Helper

This module provides a tool to help with "Getting Lost" narratives. This is particularly useful when you have a regional map already and the party is trying to find their way to a destination. If they become lost, you can trigger them to roll a set amount of dice. Based on the outcomes, this module will narrow down quadrant by quadrant where they have wound up.

## Installation
In Foundry VTT's Insall Module interface, paste the following URL into the "Manifest URL" field at the bottom and click "Install"

```
https://github.com/jconabree/foundry-getting-lost/releases/latest/download/module.zip
```

If you would like a specific version of this package, be sure to change `latest` to `tag/[VERSION]` instead.

## Usage

### Managing Lost Maps

Lost maps are a variant of Journal Pages

### Creating Lost Map
1. Create a new Journal. Recommended to create a new folder for your maps and create a Journal for each lost map.
2. Add a new page to the journal with the "Lost Map" page type.
3. Edit the page with your values

Options:
- Name
- Set map Image
- Set how many divisions there are (default 3, minimum 1, maximum 6)
- Flavor text

### Using the Lost Map
Once your map has an image and 1 to 6 divisions, click the "Run Lost Map" button. The button is shown to anyone who can edit the journal (GMs and Owners); players with Observer permission or lower do not see it. If the map is not ready (no image, or an invalid number of divisions), a warning is shown instead of running. Running a map will:
- Roll one d20 per division and post the roll to chat (default roll visibility)
- Create a new page in the journal named "<map name> - Result", placed after the existing pages
- Show the result page to players who can view the journal

The module works with any game system; the D&D 5e journal styling is only applied when the world uses dnd5e. Existing Lost Map and Result pages keep working without any migration.

### Settings
- "Show divisions in results"
  - Display the divisions by default in result pages. When unchecked, you can still click the "Show divisions" inside of the result page to show them.

## Development

### Installation
```
npm install
# Build
npm run build:all
# Or Watch
npm run watch:all
# Lint, format, type check and unit tests
npm run check
```
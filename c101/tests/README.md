# Yahtzee Playwright Tests

## Setup Instructions

### 1. Install Node.js
Download and install Node.js from: https://nodejs.org/
- Choose the LTS (Long Term Support) version
- Restart your terminal after installation

### 2. Install Dependencies
```powershell
cd c:\Work\SRC\copilot\copilot_training_101-main\c101
npm install
npx playwright install
```

### 3. Run Tests

**Run all tests (headless mode):**
```powershell
npm test
```

**Run tests with browser visible:**
```powershell
npm run test:headed
```

**Run tests in UI mode (interactive):**
```powershell
npm run test:ui
```

**Debug mode (step through tests):**
```powershell
npm run test:debug
```

## Test Coverage

The test suite includes:

1. ✅ **Game Loading** - Verifies the game loads with correct title and elements
2. ✅ **Scorecard Display** - Checks all 13 categories are shown
3. ✅ **Empty Dice** - Verifies 5 dice with emoticons are displayed
4. ✅ **Dice Rolling** - Tests the roll button and dice animation
5. ✅ **Hold/Unhold Dice** - Tests clicking dice to hold them (green color)
6. ✅ **Maximum Rolls** - Verifies button disables after 8 rolls
7. ✅ **Scoring Modal** - Tests the category selection popup
8. ✅ **Zero Points Display** - Checks 0 points show in gray
9. ✅ **Modal Closing** - Tests clicking outside to close
10. ✅ **Round Progression** - Verifies advancing to next round

## Test Results

After running tests, view the HTML report:
```powershell
npx playwright show-report
```

## Troubleshooting

**If browsers aren't installed:**
```powershell
npx playwright install
```

**Run specific test:**
```powershell
npx playwright test --grep "should load the game"
```

**Run only one browser:**
```powershell
npx playwright test --project=chromium
```

# Testing Diff View Feature

## How to Test

1. **Install the extension**:
   - Press F5 in VSCode to run the extension in a new Extension Development Host window
   - Or package it with `vsce package` and install the .vsix file

2. **Test with a Git repository**:
   - Open a Git repository with uncommitted changes
   - The "Changed Files" view should appear in the Explorer sidebar

3. **Test scenarios**:

   a. **New files** (files that don't exist in the source branch):
      - Create a new file
      - Click on it in the Changed Files view
      - Should open the file directly (not a diff view)

   b. **Modified files** (files with changes):
      - Modify an existing file
      - Click on it in the Changed Files view
      - Should open a diff split view showing:
        - For unstaged: HEAD ↔ Working Tree
        - For staged: Index ↔ Working Tree
        - For committed: Source Branch ↔ Current Branch

4. **Branch selection**:
   - Click the branch icon next to "Changed Files"
   - Select a different comparison branch
   - The diff views should update accordingly

## Expected Behavior

- New files open directly in the editor
- Modified files open in a diff split view
- The left pane shows the original version (from branch/HEAD/index)
- The right pane shows the current version
- Title bar shows: `filename (left-label ↔ right-label)`
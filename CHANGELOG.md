# Change Log

All notable changes to the **Git Branch Differ** extension will be documented in this file.

## [1.0.0] - 2025-01-25

### 🎉 Initial Release

#### Added
- **Smart Diff Views**: Automatically opens appropriate view based on file status
  - Modified files open in split diff view
  - New files open directly
  - Deleted files show deletion diff

- **Intelligent File Detection**:
  - Automatic detection of new vs modified files
  - Proper handling of deleted files
  - Support for staged, unstaged, and committed changes

- **Visual Status Indicators**:
  - Color-coded file status (U/M/D)
  - Theme-aware colors that match VS Code's Git decorations
  - Clear visual hierarchy with folder structure

- **Branch Comparison**:
  - Compare current branch against any other branch
  - Auto-detection of source branch (main/master/develop)
  - Quick branch selector in view header

- **Real-Time Updates**:
  - Automatic refresh on file save
  - Updates when switching branches
  - Responds to file creation/deletion

#### Technical Features
- Lightweight and performant
- No configuration required
- Works with any Git repository
- Supports all VS Code themes

---

## Future Roadmap

### Planned Features
- [ ] File filtering and search
- [ ] Bulk operations on changed files
- [ ] Export change list
- [ ] Integration with pull requests
- [ ] Custom comparison targets (commits, tags)

### Under Consideration
- Support for multiple repositories
- Change statistics and summary
- Quick commit from changed files view
- Inline file actions (stage, unstage, discard)
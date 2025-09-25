# Publishing Guide for Git Branch Differ

## Pre-Publishing Checklist

### ✅ 1. Icon Preparation
- [ ] Convert `icon.svg` to `icon.png` (128x128px)
- [ ] Place `icon.png` in the root directory
- [ ] Verify icon displays correctly

### ✅ 2. Code Quality
- [ ] Run `npm run compile` - ensure no errors
- [ ] Run `npm run lint` - ensure no warnings
- [ ] Test the extension in Extension Development Host (F5)
- [ ] Verify all features work as expected

### ✅ 3. Documentation
- [ ] README.md is complete and compelling
- [ ] CHANGELOG.md is up to date
- [ ] Package.json has correct metadata
- [ ] License file is present

### ✅ 4. Package Verification
- [ ] Update version number in package.json
- [ ] Ensure all necessary files are included
- [ ] Check .vscodeignore excludes unnecessary files

## Publishing Steps

### 1. Install Publishing Tools
```bash
npm install -g @vscode/vsce
```

### 2. Create a Personal Access Token
1. Go to [Azure DevOps](https://dev.azure.com/)
2. Click on User Settings → Personal Access Tokens
3. Create a new token with:
   - Organization: All accessible organizations
   - Scopes: Marketplace → Manage

### 3. Create Publisher (First Time Only)
```bash
vsce create-publisher <publisher-name>
```

### 4. Login to Publisher
```bash
vsce login <publisher-name>
```

### 5. Package the Extension
```bash
vsce package
```
This creates a `.vsix` file you can test locally.

### 6. Publish to Marketplace
```bash
vsce publish
```

Or publish with version bump:
```bash
vsce publish minor  # 1.0.0 → 1.1.0
vsce publish patch  # 1.0.0 → 1.0.1
vsce publish major  # 1.0.0 → 2.0.0
```

## Post-Publishing

### Verify Publication
1. Visit [VS Code Marketplace](https://marketplace.visualstudio.com/)
2. Search for "Git Branch Differ"
3. Verify the extension page looks correct
4. Test installation from marketplace

### Marketing
1. Share on social media
2. Post in relevant developer communities
3. Create a demo GIF/video
4. Write a blog post about the extension

### Monitor
1. Check for user reviews and feedback
2. Monitor GitHub issues
3. Respond to user questions
4. Plan future updates based on feedback

## Updating the Extension

1. Make your changes
2. Update version in `package.json`
3. Update `CHANGELOG.md`
4. Run tests
5. Run `vsce publish patch/minor/major`

## Troubleshooting

### Common Issues

**Issue**: "Error: Missing publisher name"
**Solution**: Ensure publisher field is set in package.json

**Issue**: "Error: Make sure to edit the README.md"
**Solution**: Remove template content from README

**Issue**: Icon not showing
**Solution**: Ensure icon.png is 128x128px and in root directory

**Issue**: Files missing in published extension
**Solution**: Check .vscodeignore file

## Resources

- [Publishing Extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- [Extension Manifest](https://code.visualstudio.com/api/references/extension-manifest)
- [VS Code Marketplace](https://marketplace.visualstudio.com/)
- [Azure DevOps](https://dev.azure.com/)
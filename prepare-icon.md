# Icon Preparation

The extension includes an SVG icon (`icon.svg`) that needs to be converted to PNG format for the VS Code Marketplace.

## Converting SVG to PNG

You need to convert `icon.svg` to `icon.png` with a size of 128x128 pixels.

### Option 1: Using ImageMagick (Recommended)
```bash
# Install ImageMagick if not already installed
brew install imagemagick  # macOS
# or
sudo apt-get install imagemagick  # Ubuntu/Debian

# Convert SVG to PNG
convert -background transparent icon.svg -resize 128x128 icon.png
```

### Option 2: Using an Online Converter
1. Go to [CloudConvert](https://cloudconvert.com/svg-to-png)
2. Upload `icon.svg`
3. Set dimensions to 128x128
4. Download as `icon.png`

### Option 3: Using VS Code Extension
1. Install the "SVG" extension by jock
2. Open `icon.svg` in VS Code
3. Right-click and select "SVG: Export as PNG"
4. Set size to 128x128

### Option 4: Using Inkscape
```bash
inkscape icon.svg --export-type=png --export-filename=icon.png --export-width=128 --export-height=128
```

## Icon Requirements

- **Format**: PNG
- **Size**: 128x128 pixels
- **Background**: Transparent or solid color
- **File name**: `icon.png`
- **Location**: Root directory of the extension

Once converted, the extension is ready for publishing!
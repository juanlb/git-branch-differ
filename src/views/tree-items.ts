import * as vscode from "vscode";
import * as path from "path";

/**
 * Enum representing the possible file statuses
 */
export enum FileStatus {
  STAGED = "staged",
  UNSTAGED = "unstaged",
  COMMITTED = "committed",
}

/**
 * Class representing a file item in the tree view
 */
export class FileItem extends vscode.TreeItem {
  private _decorations?: vscode.FileDecoration[];

  constructor(
    public readonly filePath: string,
    public readonly status: FileStatus,
    public readonly workspaceRoot: string,
    public readonly comparisonBranch?: string,
    public readonly isNewFile: boolean = false,
    public readonly isDeleted: boolean = false
  ) {
    // Use just the filename as the label
    const fileName = path.basename(filePath);
    const fullPath = path.join(workspaceRoot, filePath);

    super(fileName, vscode.TreeItemCollapsibleState.None);

    // Set the resource URI to get the file icon
    this.resourceUri = vscode.Uri.file(fullPath);

    // Set command based on whether this is a new file or has differences
    if (isNewFile) {
      // For new files, just open them directly
      this.command = {
        command: "vscode.open",
        arguments: [vscode.Uri.file(fullPath)],
        title: "Open File",
      };
    } else {
      // For files with differences, open diff view
      this.command = {
        command: "gitChangedFiles.openDiff",
        arguments: [this, comparisonBranch || 'main'],
        title: "Open Diff",
      };
    }

    // Add tooltip with full path and status
    this.tooltip = `${fullPath} (${status})${isNewFile ? ' - New file' : ''}${isDeleted ? ' - Deleted' : ''}`;

    this.configureDecorationByStatus(fileName, status);
  }

  /**
   * Configure the item decoration based on file status
   */
  private configureDecorationByStatus(
    fileName: string,
    status: FileStatus
  ): void {
    let statusChar = "";
    let statusColor: vscode.ThemeColor;
    let tooltipText = "";

    // Determine the appropriate color and status based on file state
    if (this.isDeleted) {
      statusChar = "D";
      statusColor = new vscode.ThemeColor("gitDecoration.deletedResourceForeground");
      tooltipText = "Deleted";
    } else if (this.isNewFile) {
      statusChar = "U";
      statusColor = new vscode.ThemeColor("gitDecoration.untrackedResourceForeground");
      tooltipText = "Untracked (new file)";
    } else {
      // Modified files
      statusChar = "M";
      statusColor = new vscode.ThemeColor("gitDecoration.modifiedResourceForeground");
      tooltipText = "Modified";
    }

    // Additional context based on staging status
    switch (status) {
      case FileStatus.STAGED:
        this.contextValue = "stagedFile";
        tooltipText = `Staged ${tooltipText.toLowerCase()}`;
        break;
      case FileStatus.UNSTAGED:
        this.contextValue = "unstagedFile";
        tooltipText = `Unstaged ${tooltipText.toLowerCase()}`;
        break;
      case FileStatus.COMMITTED:
        this.contextValue = "committedFile";
        tooltipText = `Committed ${tooltipText.toLowerCase()}`;
        break;
    }

    // Let resourceUri handle the file icon
    this.iconPath = undefined;

    // Create a TreeItemLabel with color
    const treeLabel: vscode.TreeItemLabel = {
      label: fileName
    };

    this.label = treeLabel;

    // Add colored status character on right using decorations
    this.decorations = [
      {
        badge: statusChar,
        color: statusColor,
        tooltip: tooltipText,
        propagate: true
      },
    ];
  }

  /**
   * Getter for decorations
   */
  get decorations(): vscode.FileDecoration[] | undefined {
    return this._decorations;
  }

  /**
   * Setter for decorations
   */
  set decorations(value: vscode.FileDecoration[] | undefined) {
    this._decorations = value;
  }
}

/**
 * Class representing a folder item in the tree view
 */
export class FolderItem extends vscode.TreeItem {
  children: Map<string, FolderItem | FileItem> = new Map();

  constructor(public readonly name: string, public readonly path: string) {
    super(name, vscode.TreeItemCollapsibleState.Expanded);
    this.contextValue = "folder";
    this.iconPath = new vscode.ThemeIcon("folder");
    this.tooltip = path;
  }

  /**
   * Add a child item to this folder or its subfolders
   * @param pathParts Array of path parts to process
   * @param file The file item to add
   * @param currentPath Current accumulated path
   */
  addChild(
    pathParts: string[],
    file: FileItem,
    currentPath: string = ""
  ): void {
    if (pathParts.length === 1) {
      // This is a file, add it directly to this folder
      this.children.set(pathParts[0], file);
    } else {
      // This is a subfolder
      const folderName = pathParts[0];
      const newPath = path.join(currentPath, folderName);

      // Create folder if it doesn't exist
      if (!this.children.has(folderName)) {
        this.children.set(folderName, new FolderItem(folderName, newPath));
      }

      // Get the folder and add the child to it
      const folder = this.children.get(folderName) as FolderItem;
      folder.addChild(pathParts.slice(1), file, newPath);
    }
  }
}

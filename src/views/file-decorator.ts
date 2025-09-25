import * as vscode from "vscode";
import * as path from "path";

/**
 * File decoration provider for Git changed files
 */
export class GitChangedFilesDecorationProvider implements vscode.FileDecorationProvider {
  private readonly _onDidChangeFileDecorations = new vscode.EventEmitter<vscode.Uri | vscode.Uri[] | undefined>();
  readonly onDidChangeFileDecorations = this._onDidChangeFileDecorations.event;

  private decorations = new Map<string, vscode.FileDecoration>();

  provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
    return this.decorations.get(uri.toString());
  }

  /**
   * Update decoration for a file
   */
  updateFileDecoration(
    filePath: string,
    workspaceRoot: string,
    isNew: boolean,
    isDeleted: boolean,
    isModified: boolean
  ): void {
    const fileUri = vscode.Uri.file(path.join(workspaceRoot, filePath));

    let color: vscode.ThemeColor;
    let badge: string;
    let tooltip: string;

    if (isDeleted) {
      color = new vscode.ThemeColor("gitDecoration.deletedResourceForeground");
      badge = "D";
      tooltip = "Deleted";
    } else if (isNew) {
      color = new vscode.ThemeColor("gitDecoration.untrackedResourceForeground");
      badge = "U";
      tooltip = "Untracked";
    } else if (isModified) {
      color = new vscode.ThemeColor("gitDecoration.modifiedResourceForeground");
      badge = "M";
      tooltip = "Modified";
    } else {
      // No decoration needed
      this.decorations.delete(fileUri.toString());
      this._onDidChangeFileDecorations.fire(fileUri);
      return;
    }

    const decoration: vscode.FileDecoration = {
      badge: badge,
      color: color,
      tooltip: tooltip,
      propagate: false
    };

    this.decorations.set(fileUri.toString(), decoration);
    this._onDidChangeFileDecorations.fire(fileUri);
  }

  /**
   * Clear all decorations
   */
  clearDecorations(): void {
    const uris = Array.from(this.decorations.keys()).map(uri => vscode.Uri.parse(uri));
    this.decorations.clear();
    this._onDidChangeFileDecorations.fire(uris);
  }

  dispose(): void {
    this.clearDecorations();
  }
}
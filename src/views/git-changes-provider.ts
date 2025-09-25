import * as vscode from "vscode";
import { FileItem, FolderItem, FileStatus } from "./tree-items";
import { GitChangedFilesDecorationProvider } from "./file-decorator";
import {
  getWorkspaceRoot,
  isGitRepository,
  checkGitRepository,
} from "../utils/workspace";
import {
  getCurrentBranch,
  getAllBranches,
  getDefaultSourceBranch,
  getStagedFiles,
  getUnstagedFiles,
  getCommittedFiles,
  fileExistsInBranch,
  isFileDeleted,
} from "../git/git-utils";

/**
 * Provider for the Git Changed Files Tree View
 */
export class GitChangedFilesProvider
  implements vscode.TreeDataProvider<vscode.TreeItem>
{
  // Track the last known branch
  lastKnownBranch: string | null = null;

  // Store selected comparison branch
  selectedComparisonBranch: string | null = null;

  // Root folder for the file tree
  private rootFolder: FolderItem | null = null;

  // Decoration provider reference
  private decorationProvider: GitChangedFilesDecorationProvider | null = null;

  private _onDidChangeTreeData: vscode.EventEmitter<
    vscode.TreeItem | null | undefined
  > = new vscode.EventEmitter<vscode.TreeItem | null | undefined>();

  readonly onDidChangeTreeData: vscode.Event<
    vscode.TreeItem | null | undefined
  > = this._onDidChangeTreeData.event;

  /**
   * Set the decoration provider
   */
  setDecorationProvider(provider: GitChangedFilesDecorationProvider): void {
    this.decorationProvider = provider;
  }

  /**
   * Refresh the tree view
   */
  refresh(): void {
    console.log("Refreshing Git changed files view");
    this.rootFolder = null; // Clear the cache
    if (this.decorationProvider) {
      this.decorationProvider.clearDecorations();
    }
    this._onDidChangeTreeData.fire(undefined);
  }

  /**
   * Get a tree item for display
   */
  getTreeItem(element: vscode.TreeItem): vscode.TreeItem {
    return element;
  }

  /**
   * Show branch selection dialog and update the selected branch
   */
  async selectComparisonBranch(): Promise<void> {
    const workspaceRoot = getWorkspaceRoot();

    if (!workspaceRoot) {
      vscode.window.showInformationMessage(
        "No workspace open. Please open a Git repository."
      );
      return;
    }

    // Check if we're in a Git repository
    if (!checkGitRepository(workspaceRoot)) {
      return;
    }

    try {
      // Get all available branches
      const branches = await getAllBranches(workspaceRoot);

      // Get current branch for the picker
      const currentBranch = await getCurrentBranch(workspaceRoot);

      // Find the most likely source branch
      let defaultBranch = await getDefaultSourceBranch(workspaceRoot);

      // Create quick pick items with the current selection highlighted
      const quickPickItems = branches.map((branch) => ({
        label: branch,
        description:
          branch === defaultBranch
            ? "Auto-detected source branch"
            : branch === currentBranch
            ? "Current branch"
            : "",
        picked: branch === defaultBranch,
      }));

      // Show the branch selection dialog
      const selectedBranch = await vscode.window.showQuickPick(quickPickItems, {
        placeHolder: `Select a branch to compare with ${currentBranch}`,
        title: "Select Comparison Branch",
      });

      if (selectedBranch) {
        this.selectedComparisonBranch = selectedBranch.label;
        console.log(
          `Set comparison branch to: ${this.selectedComparisonBranch}`
        );
        this.refresh();
      }
    } catch (error) {
      console.error("Error selecting branch:", error);
      vscode.window.showErrorMessage(`Failed to get branches: ${error}`);
    }
  }

  /**
   * Get children of the tree item
   */
  async getChildren(element?: vscode.TreeItem): Promise<vscode.TreeItem[]> {
    const workspaceRoot = getWorkspaceRoot();

    if (!workspaceRoot) {
      vscode.window.showInformationMessage(
        "No workspace open. Please open a Git repository."
      );
      return [this.createInfoMessage("No workspace open")];
    }

    // Check if this is a Git repository
    if (!isGitRepository(workspaceRoot)) {
      return [this.createInfoMessage("Not a Git repository")];
    }

    // If we're getting children of a folder item
    if (element instanceof FolderItem) {
      return Array.from(element.children.values());
    }

    // Root level - show branch selector and file tree
    try {
      // Get the current branch name
      const currentBranch = await getCurrentBranch(workspaceRoot);
      this.lastKnownBranch = currentBranch;

      // If no comparison branch is selected, try to auto-detect
      if (!this.selectedComparisonBranch) {
        this.selectedComparisonBranch = await getDefaultSourceBranch(
          workspaceRoot
        );
      }

      // Add a branch selector item at the top of the tree
      const branchSelectorItem = new vscode.TreeItem(
        `${this.selectedComparisonBranch}`,
        vscode.TreeItemCollapsibleState.None
      );
      branchSelectorItem.iconPath = new vscode.ThemeIcon("git-branch");
      branchSelectorItem.contextValue = "branchSelector";

      // Build or get the file tree
      if (!this.rootFolder) {
        await this.buildFileTree(workspaceRoot);
      }

      if (this.rootFolder && this.rootFolder.children.size > 0) {
        return [
          branchSelectorItem,
          ...Array.from(this.rootFolder.children.values()),
        ];
      } else {
        const emptyMessage = new vscode.TreeItem(`No changes detected`);
        emptyMessage.tooltip = "No staged, unstaged, or branch changes found";
        return [branchSelectorItem, emptyMessage];
      }
    } catch (error) {
      console.log("Error in getChildren:", error);
      vscode.window.showErrorMessage(`Error: ${error}`);
      return [this.createInfoMessage(`Error: ${error}`)];
    }
  }

  /**
   * Creates an info message tree item
   * @param message The message to display
   * @returns A tree item with the message
   */
  private createInfoMessage(message: string): vscode.TreeItem {
    const item = new vscode.TreeItem(
      message,
      vscode.TreeItemCollapsibleState.None
    );
    item.iconPath = new vscode.ThemeIcon("info");
    return item;
  }

  /**
   * Build the file tree structure
   */
  private async buildFileTree(workspaceRoot: string): Promise<void> {
    // Create root folder
    this.rootFolder = new FolderItem("root", "");

    try {
      // Get all changed files
      const stagedFiles = await getStagedFiles(workspaceRoot);
      const unstagedFiles = await getUnstagedFiles(workspaceRoot);
      const committedFiles = await getCommittedFiles(
        workspaceRoot,
        this.selectedComparisonBranch!
      );

      // Ensure rootFolder exists before adding files
      if (!this.rootFolder) {
        this.rootFolder = new FolderItem("root", "");
      }

      // Add all files to the folder structure
      await this.addFilesToTree(stagedFiles, FileStatus.STAGED, workspaceRoot);
      await this.addFilesToTree(unstagedFiles, FileStatus.UNSTAGED, workspaceRoot);
      await this.addFilesToTree(committedFiles, FileStatus.COMMITTED, workspaceRoot);
    } catch (error) {
      console.error("Error building file tree:", error);
      // Ensure we have a valid root folder even on error
      if (!this.rootFolder) {
        this.rootFolder = new FolderItem("root", "");
      }
    }
  }

  /**
   * Add files to the tree structure
   */
  private async addFilesToTree(
    files: string[],
    status: FileStatus,
    workspaceRoot: string
  ): Promise<void> {
    // Early return if no root folder
    if (!this.rootFolder) {
      console.error("Cannot add files: rootFolder is null");
      return;
    }

    for (const filePath of files) {
      // Check if file exists in the comparison branch
      let isNewFile = false;
      let deleted = false;

      if (this.selectedComparisonBranch) {
        // For committed files, check if they exist in the comparison branch
        // For staged/unstaged, check if they exist in HEAD
        const branchToCheck = status === FileStatus.COMMITTED
          ? this.selectedComparisonBranch
          : 'HEAD';

        isNewFile = !(await fileExistsInBranch(
          workspaceRoot,
          branchToCheck,
          filePath
        ));
      }

      // Check if the file is deleted (doesn't exist in working tree)
      deleted = await isFileDeleted(workspaceRoot, filePath);

      // Create file item with comparison branch, new file flag, and deleted flag
      const fileItem = new FileItem(
        filePath,
        status,
        workspaceRoot,
        this.selectedComparisonBranch || 'main',
        isNewFile,
        deleted
      );

      // Update decoration provider if available
      if (this.decorationProvider) {
        this.decorationProvider.updateFileDecoration(
          filePath,
          workspaceRoot,
          isNewFile,
          deleted,
          !isNewFile && !deleted // is modified
        );
      }

      // Split path into parts
      const pathParts = filePath.split("/");

      // Double-check rootFolder exists before accessing children
      if (!this.rootFolder) {
        console.error("rootFolder became null during file processing");
        return;
      }

      // If it's a file in the root directory
      if (pathParts.length === 1) {
        this.rootFolder.children.set(filePath, fileItem);
      } else {
        // Add to the appropriate subfolder
        this.rootFolder.addChild(pathParts, fileItem);
      }
    }
  }
}

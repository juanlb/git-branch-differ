import * as vscode from "vscode";
import * as path from "path";
import { delay } from "./utils/workspace";
import { GitChangedFilesProvider } from "./views/git-changes-provider";
import { setupGitBranchWatcher } from "./git/branch-watcher";
import { FileItem, FileStatus } from "./views/tree-items";
import { createGitUri, createHeadUri, createBranchUri, createDiffTitle } from "./utils/git-uri";
import { GitChangedFilesDecorationProvider } from "./views/file-decorator";

/**
 * Main extension activation
 * @param context The extension context
 */
export async function activate(context: vscode.ExtensionContext) {
  console.log("Git Changed Files extension activated");

  // Create tree data provider
  const treeDataProvider = new GitChangedFilesProvider();

  // Register the tree data provider for our view
  const treeView = vscode.window.createTreeView("gitChangedFilesView", {
    treeDataProvider: treeDataProvider,
    showCollapseAll: true
  });

  // Register file decoration provider
  const decorationProvider = new GitChangedFilesDecorationProvider();
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(decorationProvider)
  );

  // Pass decoration provider to tree data provider
  treeDataProvider.setDecorationProvider(decorationProvider);

  context.subscriptions.push(treeView);

  // Register commands
  registerCommands(context, treeDataProvider);

  // Set up file watchers for git repository changes
  await setupGitBranchWatcher(
    context,
    () => treeDataProvider.refresh(),
    () => treeDataProvider.lastKnownBranch
  );

  // Set up workspace event listeners
  setupWorkspaceListeners(context, treeDataProvider);
}

/**
 * Register extension commands
 * @param context The extension context
 * @param treeDataProvider The tree data provider
 */
function registerCommands(
  context: vscode.ExtensionContext,
  treeDataProvider: GitChangedFilesProvider
): void {
  // Register refresh command
  context.subscriptions.push(
    vscode.commands.registerCommand("gitChangedFiles.refresh", () => {
      console.log("Refresh command triggered");
      treeDataProvider.refresh();
    })
  );

  // Register branch selection command
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "gitChangedFiles.selectBranch",
      async () => {
        await treeDataProvider.selectComparisonBranch();
      }
    )
  );

  // Register diff command
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "gitChangedFiles.openDiff",
      async (fileItem: FileItem, comparisonBranch: string) => {
        const fullPath = path.join(fileItem.workspaceRoot, fileItem.filePath);
        const workingFileUri = vscode.Uri.file(fullPath);

        let leftUri: vscode.Uri;
        let rightUri: vscode.Uri;
        let title: string;

        // Handle deleted files specially
        if (fileItem.isDeleted) {
          // For deleted files, show the content from the comparison branch
          if (fileItem.status === FileStatus.COMMITTED) {
            // Show file from comparison branch vs empty
            leftUri = await createBranchUri(fileItem.filePath, comparisonBranch, fileItem.workspaceRoot);
            // Create an empty file URI for comparison
            rightUri = vscode.Uri.parse('untitled:').with({
              scheme: 'untitled',
              path: 'deleted'
            });
            title = createDiffTitle(fileItem.filePath, comparisonBranch, 'Deleted');
          } else {
            // For staged/unstaged deleted files, show HEAD vs empty
            leftUri = await createHeadUri(fileItem.filePath, fileItem.workspaceRoot);
            rightUri = vscode.Uri.parse('untitled:').with({
              scheme: 'untitled',
              path: 'deleted'
            });
            title = createDiffTitle(fileItem.filePath, 'HEAD', 'Deleted');
          }
        } else {
          // Handle non-deleted files
          switch (fileItem.status) {
            case FileStatus.STAGED:
              // For staged files, show diff between index and working tree
              leftUri = await createGitUri(fileItem.filePath, '', fileItem.workspaceRoot);
              rightUri = workingFileUri;
              title = createDiffTitle(fileItem.filePath, 'Index', 'Working Tree');
              break;

            case FileStatus.UNSTAGED:
              // For unstaged files, show diff between HEAD and working tree
              leftUri = await createHeadUri(fileItem.filePath, fileItem.workspaceRoot);
              rightUri = workingFileUri;
              title = createDiffTitle(fileItem.filePath, 'HEAD', 'Working Tree');
              break;

            case FileStatus.COMMITTED:
              // For committed files, show diff between source branch and current branch
              leftUri = await createBranchUri(fileItem.filePath, comparisonBranch, fileItem.workspaceRoot);
              rightUri = await createHeadUri(fileItem.filePath, fileItem.workspaceRoot);
              title = createDiffTitle(fileItem.filePath, comparisonBranch, 'Current Branch');
              break;

            default:
              // Fallback: just open the file
              await vscode.commands.executeCommand('vscode.open', workingFileUri);
              return;
          }
        }

        // Open diff view
        await vscode.commands.executeCommand(
          'vscode.diff',
          leftUri,
          rightUri,
          title
        );
      }
    )
  );
}

/**
 * Set up listeners for workspace events
 * @param context The extension context
 * @param treeDataProvider The tree data provider
 */
function setupWorkspaceListeners(
  context: vscode.ExtensionContext,
  treeDataProvider: GitChangedFilesProvider
): void {
  // Refresh when the active editor changes
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(() => {
      console.log("Active editor changed, refreshing view");
      treeDataProvider.refresh();
    })
  );

  // Refresh when files are saved with a small delay
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      console.log("File saved:", document.fileName);
      // Add a small delay to allow git to process the change
      setTimeout(() => treeDataProvider.refresh(), 300);
    })
  );

  // Refresh when files are created, deleted or renamed
  setupFileChangeListeners(context, treeDataProvider);
}

/**
 * Set up listeners for file system changes
 * @param context The extension context
 * @param treeDataProvider The tree data provider
 */
function setupFileChangeListeners(
  context: vscode.ExtensionContext,
  treeDataProvider: GitChangedFilesProvider
): void {
  // File creation events
  context.subscriptions.push(
    vscode.workspace.onDidCreateFiles(() => {
      console.log("Files created, refreshing view");
      setTimeout(() => treeDataProvider.refresh(), 300);
    })
  );

  // File deletion events
  context.subscriptions.push(
    vscode.workspace.onDidDeleteFiles(() => {
      console.log("Files deleted, refreshing view");
      setTimeout(() => treeDataProvider.refresh(), 300);
    })
  );

  // File rename events
  context.subscriptions.push(
    vscode.workspace.onDidRenameFiles(() => {
      console.log("Files renamed, refreshing view");
      setTimeout(() => treeDataProvider.refresh(), 300);
    })
  );
}

// This method is called when your extension is deactivated
export function deactivate() {
  console.log("Git Changed Files extension deactivated");
}

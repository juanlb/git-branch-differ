import * as vscode from "vscode";
import * as path from "path";

/**
 * Create a Git URI for a specific file at a given ref
 * @param filePath Path to the file relative to workspace root
 * @param ref Git reference (branch name, commit hash, HEAD, etc.)
 * @param workspaceRoot Path to the workspace root
 * @returns vscode.Uri for the Git version of the file
 */
export async function createGitUri(
  filePath: string,
  ref: string,
  workspaceRoot: string
): Promise<vscode.Uri> {
  // Build absolute path
  const absolutePath = path.join(workspaceRoot, filePath);

  // Create the query JSON
  const query = JSON.stringify({
    path: absolutePath,
    ref: ref || 'HEAD'
  });

  // Create git URI using VSCode's git scheme
  // Format: git:/path/to/file.ext?{"path":"/absolute/path","ref":"branch"}
  return vscode.Uri.file(absolutePath).with({
    scheme: 'git',
    query: query
  });
}

/**
 * Create a URI for the index (staged) version of a file
 * @param filePath Path to the file relative to workspace root
 * @param workspaceRoot Path to the workspace root
 * @returns vscode.Uri for the staged version
 */
export async function createStagedUri(
  filePath: string,
  workspaceRoot: string
): Promise<vscode.Uri> {
  return createGitUri(filePath, '', workspaceRoot); // Empty ref means index/staged
}

/**
 * Create a URI for the HEAD version of a file
 * @param filePath Path to the file relative to workspace root
 * @param workspaceRoot Path to the workspace root
 * @returns vscode.Uri for the HEAD version
 */
export async function createHeadUri(
  filePath: string,
  workspaceRoot: string
): Promise<vscode.Uri> {
  return createGitUri(filePath, 'HEAD', workspaceRoot);
}

/**
 * Create a URI for a file at a specific branch
 * @param filePath Path to the file relative to workspace root
 * @param branch Branch name
 * @param workspaceRoot Path to the workspace root
 * @returns vscode.Uri for the branch version
 */
export async function createBranchUri(
  filePath: string,
  branch: string,
  workspaceRoot: string
): Promise<vscode.Uri> {
  return createGitUri(filePath, branch, workspaceRoot);
}

/**
 * Generate a title for diff view
 * @param filePath Path to the file
 * @param leftLabel Label for the left side
 * @param rightLabel Label for the right side
 * @returns Formatted title string
 */
export function createDiffTitle(
  filePath: string,
  leftLabel: string,
  rightLabel: string
): string {
  const fileName = filePath.split('/').pop() || filePath;
  return `${fileName} (${leftLabel} ↔ ${rightLabel})`;
}
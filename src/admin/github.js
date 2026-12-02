// Reads and writes the site's repository through the GitHub API, with the editor's access key.
const API_ROOT = 'https://api.github.com';
const FILE_MODE = '100644';

export class GitHubError extends Error {
  constructor(status, body) {
    super(`GitHub answered ${status}: ${body.slice(0, 200)}`);
    this.status = status;
  }
}

export function createRepoClient({ repo, branch, token }) {
  async function request(path, { method = 'GET', body, raw = false } = {}) {
    const response = await fetch(`${API_ROOT}/repos/${repo}/${path}`, {
      method,
      // GitHub lets browsers reuse an answer for a minute; the manager must always see the latest state.
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new GitHubError(response.status, await response.text());
    return raw ? response.text() : response.json();
  }

  const contentsPath = (path) => `contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${branch}`;

  return {
    // The entries of a folder, each with `name` and `type` ('file' or 'dir').
    listFolder: (path) => request(contentsPath(path)),
    readText: (path) => request(contentsPath(path), { raw: true }),

    // Puts all changes into one commit on the branch.
    // `writes` are { path, text } or { path, base64 }; `deletions` are paths. `onUpload` is called after each
    // uploaded file with the number uploaded so far.
    async commit({ message, writes, deletions, onUpload }) {
      const head = (await request(`git/ref/heads/${branch}`)).object.sha;
      const baseTree = (await request(`git/commits/${head}`)).tree.sha;

      const tree = [];
      let uploaded = 0;
      for (const write of writes) {
        if (write.text !== undefined) {
          tree.push({ path: write.path, mode: FILE_MODE, type: 'blob', content: write.text });
        } else {
          const blob = await request('git/blobs', { method: 'POST', body: { content: write.base64, encoding: 'base64' } });
          tree.push({ path: write.path, mode: FILE_MODE, type: 'blob', sha: blob.sha });
          onUpload(++uploaded);
        }
      }
      for (const path of deletions) tree.push({ path, mode: FILE_MODE, type: 'blob', sha: null });

      const newTree = await request('git/trees', { method: 'POST', body: { base_tree: baseTree, tree } });
      const commit = await request('git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [head] } });
      await request(`git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha } });
    },
  };
}

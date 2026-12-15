import assert from 'node:assert/strict'
import { exercise } from './browser.mjs'

const HELPERS = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>

struct TreeNode { int val; struct TreeNode *left; struct TreeNode *right; };
#define TP_LINE_MAX 65536
#define TP_NODE_MAX 4096
static char tp_line[TP_LINE_MAX];
static int tp_read_line(char *buf, int cap) {
  if (!fgets(buf, cap, stdin)) { if (cap>0) buf[0]=0; return 0; }
  size_t n=strlen(buf);
  while (n>0 && (buf[n-1]=='\\n'||buf[n-1]=='\\r')) buf[--n]=0;
  return 1;
}
static int tp_ci_eq(const char *a, const char *b) {
  while (*a && *b) {
    char ca=(char)tolower((unsigned char)*a++);
    char cb=(char)tolower((unsigned char)*b++);
    if (ca!=cb) return 0;
  }
  return !*a && !*b;
}
static int tp_next_token(const char **ps, char *buf, int cap) {
  const char *s=*ps;
  while (*s && (isspace((unsigned char)*s) || *s==',' || *s=='[' || *s==']')) s++;
  if (!*s) { *ps=s; return 0; }
  int n=0;
  while (*s && !isspace((unsigned char)*s) && *s!=',' && *s!='[' && *s!=']') {
    if (n+1<cap) buf[n++]=*s;
    s++;
  }
  buf[n]=0; *ps=s; return n>0;
}
static struct TreeNode *tp_new(int v) {
  struct TreeNode *n=(struct TreeNode*)malloc(sizeof(*n));
  n->val=v; n->left=n->right=NULL; return n;
}
static struct TreeNode *tp_build_tree(int *vals, int *nulls, int len) {
  if (len<=0) return NULL;
  struct TreeNode **nodes=(struct TreeNode**)calloc((size_t)len,sizeof(struct TreeNode*));
  for (int i=0;i<len;i++) nodes[i]=nulls[i]?NULL:tp_new(vals[i]);
  int kids=1;
  for (int i=0;i<len;i++) {
    if (!nodes[i]) continue;
    if (kids<len) { nodes[i]->left=nodes[kids]; kids++; }
    if (kids<len) { nodes[i]->right=nodes[kids]; kids++; }
  }
  struct TreeNode *root=nodes[0]; free(nodes); return root;
}
static struct TreeNode *tp_parse_tree(const char *s) {
  int vals[TP_NODE_MAX], nulls[TP_NODE_MAX], n=0;
  char tok[64];
  while (n<TP_NODE_MAX && tp_next_token(&s, tok, 64)) {
    if (tp_ci_eq(tok,"null")||tp_ci_eq(tok,"nil")) { vals[n]=0; nulls[n]=1; n++; }
    else { vals[n]=(int)strtol(tok,NULL,10); nulls[n]=0; n++; }
  }
  return tp_build_tree(vals,nulls,n);
}
static struct TreeNode *tp_read_tree(void) {
  if (!tp_read_line(tp_line, TP_LINE_MAX)) return NULL;
  return tp_parse_tree(tp_line);
}
static void tp_print_int_array(int *a, int n) {
  for (int i=0;i<n;i++) { if (i) putchar(' '); printf("%d", a[i]); }
}
static void tp_print_int_array_lines(int *a, int n) {
  for (int i=0;i<n;i++) printf("%d\\n", a[i]);
}
`

const BAD = `${HELPERS}
static void bad_walk(struct TreeNode* node, int* out, int* n, int cap) {
  if (!node) return;
  bad_walk(node->left, out, n, cap);
  if (*n < cap) out[(*n)++] = node->val;
  bad_walk(node->right, out, n, cap);
}
int* preorderTraversal(struct TreeNode* root, int* returnSize) {
  int cap = 128;
  int* out = (int*)malloc(sizeof(int) * (size_t)cap);
  int n = 0;
  bad_walk(root, out, &n, cap);
  *returnSize = n;
  return out;
}
int main(void) {
  struct TreeNode* root = tp_read_tree();
  int rs = 0;
  int* res = preorderTraversal(root, &rs);
  tp_print_int_array(res, rs);
  putchar('\\n');
  return 0;
}
`

/** Correct preorder, printed one value per line (multi-line stdout). */
const GOOD_LINES = `${HELPERS}
static void good_walk(struct TreeNode* node, int* out, int* n, int cap) {
  if (!node) return;
  if (*n >= cap) return;
  out[(*n)++] = node->val;
  good_walk(node->left, out, n, cap);
  good_walk(node->right, out, n, cap);
}
int* preorderTraversal(struct TreeNode* root, int* returnSize) {
  int cap = 128;
  int* out = (int*)malloc(sizeof(int) * (size_t)cap);
  int n = 0;
  good_walk(root, out, &n, cap);
  *returnSize = n;
  return out;
}
int main(void) {
  struct TreeNode* root = tp_read_tree();
  int rs = 0;
  int* res = preorderTraversal(root, &rs);
  tp_print_int_array_lines(res, rs);
  return 0;
}
`

const GOOD = `${HELPERS}
static void good_walk(struct TreeNode* node, int* out, int* n, int cap) {
  if (!node) return;
  if (*n >= cap) return;
  out[(*n)++] = node->val;
  good_walk(node->left, out, n, cap);
  good_walk(node->right, out, n, cap);
}
int* preorderTraversal(struct TreeNode* root, int* returnSize) {
  int cap = 128;
  int* out = (int*)malloc(sizeof(int) * (size_t)cap);
  int n = 0;
  good_walk(root, out, &n, cap);
  *returnSize = n;
  return out;
}
int main(void) {
  struct TreeNode* root = tp_read_tree();
  int rs = 0;
  int* res = preorderTraversal(root, &rs);
  tp_print_int_array(res, rs);
  putchar('\\n');
  return 0;
}
`

/** Scalar: max depth of binary tree. */
const DEPTH = `${HELPERS}
int maxDepth(struct TreeNode* root) {
  if (!root) return 0;
  int L = maxDepth(root->left), R = maxDepth(root->right);
  return (L > R ? L : R) + 1;
}
int main(void) {
  struct TreeNode* root = tp_read_tree();
  printf("%d\\n", maxDepth(root));
  return 0;
}
`

await exercise(async ({ page, open, edit, submit }) => {
  await open('preorder')
  const code = () => page.$eval('.cm-content', (e) => e.innerText.trim())
  assert.equal(await code(), '')
  await edit('int x;')
  await page.click('button[title="恢复初始代码"]')
  await page.waitForFunction(() => document.querySelector('.cm-content').innerText.trim() === '')
  assert.match(await page.$eval('.statement', (e) => e.innerText), /NULL/)
  assert.match(await submit('   \n\t ', false), /提交内容为空/)
  assert.match(await submit(BAD, false), /实际输出/)
  const actual = await page.$eval('.cases details[open] .diff div:last-child pre', (e) => e.innerText)
  assert.equal(actual.trim(), '1 3 2')
  await submit(GOOD_LINES, true)
  await submit(GOOD, true)
  await open('max-depth')
  await submit(DEPTH, true)
})

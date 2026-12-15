function e(e){return Array.isArray(e)&&(e.length===0||e.every(e=>e===null||typeof e==`number`))}function t(e){return JSON.stringify(e)}function n(e,t){return t.length===0?`int* ${e} = NULL; int ${e}_len = 0;\n`:`int ${e}_data[] = {${t.join(`, `)}}; int ${e}_len = ${t.length}; int* ${e} = ${e}_data;\n`}function r(e,t){return t.length===0?`int* ${e}_vals = NULL; int* ${e}_nulls = NULL; int ${e}_len = 0;\n`:`int ${e}_vals_data[] = {${t.map(e=>e===null?0:e).join(`, `)}}; int ${e}_nulls_data[] = {${t.map(e=>+(e===null)).join(`, `)}}; int ${e}_len = ${t.length}; int* ${e}_vals = ${e}_vals_data; int* ${e}_nulls = ${e}_nulls_data;\n`}function i(e,t){if(t.length===0)return`int** ${e} = NULL; int ${e}_rows = 0; int* ${e}_cols = NULL;\n`;let n=[],r=[];return t.forEach((t,i)=>{t.length===0?n.push(`int* ${e}_r${i} = NULL;`):n.push(`int ${e}_r${i}_data[] = {${t.join(`, `)}}; int* ${e}_r${i} = ${e}_r${i}_data;`),r.push(`${e}_r${i}`)}),n.push(`int* ${e}_rows_data[] = {${r.join(`, `)}};`),n.push(`int ${e}_cols_data[] = {${t.map(e=>e.length).join(`, `)}};`),n.push(`int** ${e} = ${e}_rows_data; int ${e}_rows = ${t.length}; int* ${e}_cols = ${e}_cols_data;`),n.join(`
`)+`
`}function a(t,n,r,i){if(i)return i;if(e(r)){if(t===`raw`||t===`raw_tree_return`)return`int_array`;if(t===`trees`||t===`trees_return`)return`tree`;if(t===`value`||t===`tree_return`||t===`serialize`||t===`lca`)return n===0?`tree`:`int`}return typeof r==`number`?Number.isInteger(r)?`int`:`float`:typeof r==`boolean`?`bool`:typeof r==`string`?`string`:Array.isArray(r)&&r.every(e=>Array.isArray(e))?`int_matrix`:Array.isArray(r)&&r.every(e=>typeof e==`number`)?`int_array`:`int`}function o(a,o,s){switch(o){case`tree`:return{decls:r(a,e(s)?s:[]),exprParts:[`tp_build_tree(${a}_vals, ${a}_nulls, ${a}_len)`]};case`int`:return{decls:``,exprParts:[String(s)]};case`float`:return{decls:``,exprParts:[String(s)]};case`bool`:return{decls:``,exprParts:[s?`true`:`false`]};case`string`:return{decls:`char* ${a}_str = ${t(String(s))};\n`,exprParts:[`${a}_str`]};case`int_array`:return{decls:n(a,Array.isArray(s)?s.map(e=>Number(e)):[]),exprParts:[a,`${a}_len`]};case`double_array`:{let e=Array.isArray(s)?s.map(e=>Number(e)):[];return e.length===0?{decls:`double* ${a} = NULL; int ${a}_len = 0;\n`,exprParts:[a,`${a}_len`]}:{decls:`double ${a}_data[] = {${e.join(`, `)}}; int ${a}_len = ${e.length}; double* ${a} = ${a}_data;\n`,exprParts:[a,`${a}_len`]}}case`int_matrix`:return{decls:i(a,Array.isArray(s)?s.map(e=>Array.isArray(e)?e.map(e=>Number(e)):[]):[]),exprParts:[a,`${a}_rows`,`${a}_cols`]};default:return{decls:``,exprParts:[`0`]}}}function s(e,t,n,r){let i=e.functionName,a=e.judgeMode??`value`,o=t.returnKind,s=[];if(a===`serialize`)return s.push(`struct TreeNode* _root = ${n[0]??`NULL`};`),s.push(`char* _ser = serialize(_root);`),s.push(`struct TreeNode* _back = deserialize(_ser);`),s.push(`tp_print_tree_list(_back);`),s.join(`
`);if(a===`lca`)return s.push(`struct TreeNode* _root = ${n[0]??`NULL`};`),s.push(`int _p = ${n[1]??`0`};`),s.push(`int _q = ${n[2]??`0`};`),s.push(`struct TreeNode* _pn = tp_find_node(_root, _p);`),s.push(`struct TreeNode* _qn = tp_find_node(_root, _q);`),s.push(`struct TreeNode* _res = ${i}(_root, _pn, _qn);`),s.push(`if (_res) printf("%d", _res->val); else printf("null");`),s.join(`
`);let c=n.join(`, `);return a===`tree_return`||a===`trees_return`||a===`raw_tree_return`||o===`tree`?(s.push(`struct TreeNode* _res = ${i}(${c});`),s.push(`tp_print_tree_list(_res);`),s.join(`
`)):o===`int`?(s.push(`int _res = ${i}(${c});`),s.push(`printf("%d", _res);`),s.join(`
`)):o===`bool`?(s.push(`bool _res = ${i}(${c});`),s.push(`printf(_res ? "true" : "false");`),s.join(`
`)):o===`float`?(s.push(`double _res = ${i}(${c});`),s.push(`printf("%.10g", _res);`),s.join(`
`)):o===`string`?(s.push(`char* _res = ${i}(${c});`),s.push(`tp_print_string(_res);`),s.join(`
`)):o===`optional_int`?(s.push(`int* _res = ${i}(${c});`),s.push(`if (_res) printf("%d", *_res); else printf("null");`),s.join(`
`)):o===`int_array`?(s.push(`int _rs = 0;`),s.push(`int* _res = ${i}(${c}, &_rs);`),s.push(`tp_print_int_array(_res, _rs);`),s.join(`
`)):o===`double_array`?(s.push(`int _rs = 0;`),s.push(`double* _res = ${i}(${c}, &_rs);`),s.push(`tp_print_double_array(_res, _rs);`),s.join(`
`)):o===`string_array`?(s.push(`int _rs = 0;`),s.push(`char** _res = ${i}(${c}, &_rs);`),s.push(`tp_print_string_array(_res, _rs);`),s.join(`
`)):o===`int_matrix`?(s.push(`int _rs = 0; int* _cols = NULL;`),s.push(`int** _res = ${i}(${c}, &_rs, &_cols);`),s.push(`tp_print_int_matrix(_res, _rs, _cols);`),s.join(`
`)):o===`string_matrix`?(s.push(`int _rs = 0; int* _cols = NULL;`),s.push(`char*** _res = ${i}(${c}, &_rs, &_cols);`),s.push(`tp_print_string_matrix(_res, _rs, _cols);`),s.join(`
`)):(s.push(`/* unsupported return kind for case ${r} */`),s.push(`printf("null");`),s.join(`
`))}function c(e,t){let n=e.judgeMode??`value`,r=e.cAbi,i=[];return e.tests.forEach((t,c)=>{let l=[],u=[];if(n===`lca`){let e=o(`t${c}_a0`,`tree`,t.args[0]??[]);l.push(e.decls),u=[e.exprParts[0],String(t.args[1]),String(t.args[2])]}else{let e=r.params.map(e=>e.kind);t.args.forEach((t,r)=>{let i=a(n,r,t,e[r]),s=o(`t${c}_a${r}`,i,t);l.push(s.decls),u.push(...s.exprParts)})}let d=s(e,r,u,c);i.push(`fputs(${c===0?`"["`:`","`}, stdout);\nfputs("{\\"index\\":${c},\\"actual\\":", stdout);\n{\n${l.join(``)}${d}\n}\nfputs("}", stdout);\n`)}),`/* TreePath in-browser C judge harness — generated */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>
#include <math.h>
#include <limits.h>
#include <stdint.h>

struct TreeNode {
  int val;
  struct TreeNode *left;
  struct TreeNode *right;
};

static struct TreeNode* tp_new(int v) {
  struct TreeNode* n = (struct TreeNode*)malloc(sizeof(struct TreeNode));
  n->val = v; n->left = NULL; n->right = NULL;
  return n;
}

static struct TreeNode* tp_build_tree(int* vals, int* nulls, int len) {
  if (len <= 0) return NULL;
  struct TreeNode** nodes = (struct TreeNode**)calloc((size_t)len, sizeof(struct TreeNode*));
  for (int i = 0; i < len; i++) {
    if (nulls && nulls[i]) nodes[i] = NULL;
    else nodes[i] = tp_new(vals[i]);
  }
  int kids = 1;
  for (int i = 0; i < len; i++) {
    if (!nodes[i]) continue;
    if (kids < len) { nodes[i]->left = nodes[kids]; kids++; }
    if (kids < len) { nodes[i]->right = nodes[kids]; kids++; }
  }
  struct TreeNode* root = nodes[0];
  free(nodes);
  return root;
}

static struct TreeNode* tp_find_node(struct TreeNode* root, int val) {
  if (!root) return NULL;
  if (root->val == val) return root;
  struct TreeNode* L = tp_find_node(root->left, val);
  if (L) return L;
  return tp_find_node(root->right, val);
}

static void tp_print_string(const char* s) {
  if (!s) { printf("null"); return; }
  putchar('"');
  for (const unsigned char* p = (const unsigned char*)s; *p; p++) {
    unsigned char c = *p;
    if (c == '"' || c == '\\\\') { putchar('\\\\'); putchar((char)c); }
    else if (c == '\\n') { putchar('\\\\'); putchar('n'); }
    else if (c == '\\r') { putchar('\\\\'); putchar('r'); }
    else if (c == '\\t') { putchar('\\\\'); putchar('t'); }
    else if (c < 0x20) printf("\\\\u%04x", c);
    else putchar((char)c);
  }
  putchar('"');
}

static void tp_print_int_array(int* a, int n) {
  putchar('[');
  for (int i = 0; i < n; i++) {
    if (i) putchar(',');
    printf("%d", a[i]);
  }
  putchar(']');
}

static void tp_print_double_array(double* a, int n) {
  putchar('[');
  for (int i = 0; i < n; i++) {
    if (i) putchar(',');
    printf("%.10g", a[i]);
  }
  putchar(']');
}

static void tp_print_string_array(char** a, int n) {
  putchar('[');
  for (int i = 0; i < n; i++) {
    if (i) putchar(',');
    tp_print_string(a ? a[i] : NULL);
  }
  putchar(']');
}

static void tp_print_int_matrix(int** a, int rows, int* cols) {
  putchar('[');
  for (int i = 0; i < rows; i++) {
    if (i) putchar(',');
    tp_print_int_array(a ? a[i] : NULL, cols ? cols[i] : 0);
  }
  putchar(']');
}

static void tp_print_string_matrix(char*** a, int rows, int* cols) {
  putchar('[');
  for (int r = 0; r < rows; r++) {
    if (r) putchar(',');
    putchar('[');
    int cmax = cols ? cols[r] : 0;
    for (int c = 0; c < cmax; c++) {
      if (c) putchar(',');
      tp_print_string(a && a[r] ? a[r][c] : NULL);
    }
    putchar(']');
  }
  putchar(']');
}

static void tp_print_tree_list(struct TreeNode* root) {
  if (!root) { printf("[]"); return; }
  struct TreeNode** q = (struct TreeNode**)malloc(sizeof(struct TreeNode*) * 4096);
  int* out_vals = (int*)malloc(sizeof(int) * 4096);
  int* out_null = (int*)malloc(sizeof(int) * 4096);
  int qh = 0, qt = 0, on = 0;
  q[qt++] = root;
  while (qh < qt) {
    struct TreeNode* n = q[qh++];
    if (!n) {
      out_vals[on] = 0; out_null[on] = 1; on++;
    } else {
      out_vals[on] = n->val; out_null[on] = 0; on++;
      if (qt < 4095) q[qt++] = n->left;
      if (qt < 4095) q[qt++] = n->right;
    }
  }
  while (on > 0 && out_null[on - 1]) on--;
  putchar('[');
  for (int i = 0; i < on; i++) {
    if (i) putchar(',');
    if (out_null[i]) printf("null");
    else printf("%d", out_vals[i]);
  }
  putchar(']');
  free(q); free(out_vals); free(out_null);
}

${e.harnessExtras??``}

/* ===== user solution ===== */
${t}
/* ===== end user solution ===== */

int main(void) {
  fputs("{\\"cases\\":", stdout);
${i.join(`
`)}
  fputs("]}\\n", stdout);
  return 0;
}
`}export{c as buildJudgeSource};
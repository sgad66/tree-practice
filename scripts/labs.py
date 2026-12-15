"""CH8/CH9 labs. Python oracles are independent of the runnable C examples."""
from bisect import bisect_left


def shell(a, gap):
    b = a.copy()
    for i in range(gap):
        b[i::gap] = sorted(b[i::gap])
    return b


def partition(a):
    a = a.copy()
    k = 0
    for i in range(len(a)-1):
        if a[i] < a[-1]:
            a[i], a[k] = a[k], a[i]
            k += 1
    a[k], a[-1] = a[-1], a[k]
    return a


def selection(a):
    b = a.copy()
    swaps = 0
    for i in range(len(b)):
        j = b.index(min(b[i:]), i)
        if i != j:
            swaps += 1
            b[i], b[j] = b[j], b[i]
    return swaps


def heap(a):
    a = a.copy()
    def down(i):
        j = max([k for k in (i,2*i+1,2*i+2) if k<len(a)], key=a.__getitem__)
        if j!=i:
            a[i],a[j] = a[j],a[i]
            down(j)
    for i in reversed(range(len(a)//2)):
        down(i)
    return a


def trace(a, key):
    if not a:
        return []
    m = (len(a)-1)//2
    if a[m]==key:
        return [key]
    return [a[m]] + trace(a[:m] if key<a[m] else a[m+1:],key)


def block(a, x):
    groups=[a[i:i+3] for i in range(0,len(a),3)]
    for j,g in enumerate(groups,1):
        if max(g)>=x:
            return j+(g.index(x)+1 if x in g else len(g))
    return len(groups)


def hash_insert(a, double=False, count=False):
    occupied=set()
    pos=[]
    total=0
    for x in a:
        step=1+x%9 if double else 1
        for i in range(11):
            j=(x+i*step)%11
            total+=1
            if j not in occupied:
                occupied.add(j)
                pos.append(j)
                break
    return total if count else pos


def chapters():
    out=[]
    mixed=[[5,3,4,1,2],[7],[1,1,3,5],[4,3,2,1],[4,-1,4,0,-1,9],[20,0,0,2,17,3,9]]
    digits=[[42,31,23,11,15],[0],[10,20,11,31],[99,8,7,6],[0,0,11,21,1],[52,22,54,20,103]]
    ordered=[([1,3,5,7,9,11],9),([2],1),([1,2,3,4],1),([1,2,3,5],4),([2,4,6],9),([1,2,3,4,5],5)]
    repeated=[([1,2,2,2,5],2),([5],5),([2,2,3],1),([1,2,3],4),([2,2,2,2],2),([1,4,8],6)]
    hashes=[[10,21,32,0],[0],[7,18,29],[11,22,44,55,66,77],[3,4,5,14,15],[9,10,20,31,42,53,64,75,86,97,108]]
    def lab(slides, slug, title, level, statement, output, rule, demo, trap, cost, cases, oracle, code, extra='', constraint=''):
        section=slides.split()[0]
        topic='sa_sort' if section=='CH8' else 'sa_search'
        arg='x' if extra else ''
        params=[dict(name='n',kind='int'),dict(name='a',kind='int_array')]
        if extra:
            params.append(dict(name=arg,kind='int'))
        tests=[]
        for i,case in enumerate(cases):
            a,x=case if extra else (case,None)
            args=[len(a),a]+([x] if extra else [])
            val=oracle(a,x) if extra else oracle(a)
            tests.append(dict(inputLabel=' · '.join(' '.join(map(str,v)) if isinstance(v,list) else str(v) for v in args),
                              args=args,expected=val,sample=i<2))
        vector=isinstance(tests[0]['expected'],list)
        def fmt(v):
            return ' '.join(map(str,v)) if isinstance(v,list) else str(v)
        examples=[dict(input='\n'.join(map(fmt,t['args'])),output=fmt(t['expected'])) for t in tests[:2]]
        prefix=('#include <stdio.h>\n\nint main(void) {\n'
                '    int n, a[128];\n    if (scanf("%d", &n) != 1) return 0;\n'
                '    for (int i = 0; i < n; ++i) scanf("%d", &a[i]);\n')
        if extra:
            prefix+='    int x;\n    scanf("%d", &x);\n'
        suffix='\n    return 0;\n}\n'
        solution=prefix+'\n'+'\n'.join('    '+line for line in code.strip().splitlines())+suffix
        out.append(dict(id='lab-'+slug,title=title,topic=topic,difficulty=level,statement=statement,
            examples=examples,constraints=['1 ≤ n ≤ 128，元素为 −1000 到 1000 的整数。']+([constraint] if constraint else []),
            functionName='main',starterCode=prefix+'\n    // 在这里处理数据并输出结果'+suffix,
            judgeMode='raw',cAbi=dict(params=params,returnKind='int_array' if vector else 'int'),tests=tests,
            lesson=dict(source=slides,input='第一行输入 n，第二行输入 n 个整数。'+extra,output=output,
                        rule=rule,demo=demo,trap=trap,cost=cost,solution=solution)))
    show='for (int i = 0; i < n; ++i) printf("%d ", a[i]);'
    lab('CH8 第 9–16 页','insertion','直接插入排序的移动次数','简单',
        '按升序做直接插入排序。每次把已有元素向右挪一格算一次移动，暂存和写回待插入值不计。','输出移动总次数。',
        '处理第 i 项前，前 i 项已经有序。暂存当前值，从右往左把更大的值右移，空位就是插入位置。',
        '5 3 4 1 2 中，插入 3 时移动 5，插入 4 时再移动 5。插入 1、2 时分别移 3 个，所以共 1+1+3+3=8 次。',
        '比较要用 >。相等元素不移动，原相对顺序才能保留。每次右移也正好消去一个逆序对。','最坏 O(n²)，已有序时 O(n)，额外空间 O(1)。',
        mixed,lambda a:sum(v>w for i,v in enumerate(a) for w in a[i+1:]),'''
int moves = 0;
for (int i = 1; i < n; ++i) {
    int temp = a[i], j = i;
    while (j > 0 && a[j-1] > temp) {
        a[j] = a[j-1];
        --j;
        ++moves;
    }
    a[j] = temp;
}
printf("%d", moves);''')
    lab('CH8 第 18–23 页','shell','希尔排序的一趟分组','中等',
        '只做给定增量 x 的一趟希尔排序，让下标对 x 取模相同的元素各自升序。','按原下标次序输出该趟结束后的数组。',
        '把插入排序的相邻距离从 1 改为 x。对 i 从 x 开始扫描，每次只与 i−x、i−2x 等位置比较。',
        '5 3 4 1 2 取 x=2，偶数下标组 5 4 2 变成 2 4 5，奇数组 3 1 变成 1 3，交织回去得到 2 1 4 3 5。',
        '一趟只保证组内有序，不能把各组首尾拼接，也不要继续执行增量 1。','最坏 O(n²/x)，额外空间 O(1)。',
        list(zip(mixed,[2,1,1,3,2,3])),shell,'''
for (int i=x; i<n; ++i) {
    int t=a[i], j=i;
    while (j>=x && a[j-x]>t) {
        a[j]=a[j-x];
        j-=x;
    }
    a[j]=t;
}
'''+show,'第三行输入增量 x（1 ≤ x ≤ n）。')
    lab('CH8 第 25–29 页','bubble','冒泡排序的首趟结果','简单',
        '从左到右比较相邻两项。左边较大就交换，只扫描一趟。','输出一趟之后的数组。',
        '每次比较后，扫描范围内的最大值都到了范围最右端，下一次继续用它比较。',
        '5 3 4 1 2 中，5 依次和 3、4、1、2 交换，最终是 3 4 1 2 5。','循环条件用 i+1<n，且只做一轮。','时间 O(n)，额外空间 O(1)。',
        mixed,lambda a:[min(max(a[:i]),a[i]) for i in range(1,len(a))]+[max(a)],'''
for (int i=0; i+1<n; ++i) {
    if (a[i]>a[i+1]) {
        int t=a[i]; a[i]=a[i+1]; a[i+1]=t;
    }
}
'''+show)
    lab('CH8 第 33–37 页','median','快速排序的三数取中','简单',
        '用 0 起始下标，取 a[0]、a[⌊(n−1)/2⌋]、a[n−1] 三个值的中位数作为枢轴。','输出枢轴值。',
        '中位数等于三数之和减最大数再减最小数。也可以按左中、左右、中右的顺序做三次比较交换。',
        '5 3 4 1 2 取出 5、4、2，排序后为 2、4、5，故选 4。','偶数长度取靠左的中间下标，结果是值而非下标。','取枢轴 O(1) 时间和空间。读取整组输入仍需 O(n)。',
        [mixed[0],[7,7,1],*mixed[2:]],lambda a:sorted([a[0],a[(len(a)-1)//2],a[-1]])[1],'''
int l=a[0], m=a[(n-1)/2], r=a[n-1], t;
if (l>m) { t=l; l=m; m=t; }
if (l>r) { t=l; l=r; r=t; }
if (m>r) { t=m; m=r; r=t; }
printf("%d",m);''',constraint='本题 n ≥ 3。')
    lab('CH8 第 30–40 页','partition','快速排序的一次划分','中等',
        '采用末元素为枢轴的划分。令 k=0，从左到右扫描前 n−1 项。遇到严格小于枢轴的值就与 a[k] 交换并把 k 加一。最后交换 a[k] 和末元素。',
        '输出一次划分后的数组。','不变量是区间 [0,k) 内的元素严格小于枢轴，区间 [k,i) 内的元素都不小于枢轴。',
        '5 3 4 1 2 取 2 为枢轴。1 与 5 交换，k 变为 1。最后 2 与 3 交换，得到 1 2 4 5 3。','相等值留在右侧。左右部分都不必完全有序，划分方案也不能随意换。','时间 O(n)，额外空间 O(1)。',
        mixed,partition,'''
int k=0, t;
for (int i=0; i<n-1; ++i) {
    if (a[i]<a[n-1]) {
        t=a[k]; a[k]=a[i]; a[i]=t;
        ++k;
    }
}
t=a[k]; a[k]=a[n-1]; a[n-1]=t;
'''+show)
    lab('CH8 第 41–46 页','select','选择排序的实际交换次数','简单',
        '每轮选未排序区中最先出现的最小值放到区首。两个下标不同才进行交换。','输出交换次数。',
        '一轮扫描只记录最小下标，扫描结束后再交换，不能边找边换。','5 3 4 1 2 先交换 5 和 1，再交换 3 和 2，最后交换 4 和 3，共 3 次。','选择排序的比较次数固定，实际交换次数依赖数据。相同最小值保留靠前者。','时间 O(n²)，额外空间 O(1)。',
        mixed,selection,'''
int swaps=0;
for (int i=0; i<n; ++i) {
    int j=i;
    for (int k=i+1; k<n; ++k) if (a[k]<a[j]) j=k;
    if (i!=j) {
        int t=a[i]; a[i]=a[j]; a[j]=t;
        ++swaps;
    }
}
printf("%d",swaps);''')
    lab('CH8 第 48–62 页','heap','自底向上建立最大堆','中等',
        '从最后一个非叶结点向根依次下沉。每步选择较大的孩子，孩子相等时选左边，父值不小于孩子就停止。','按层序输出建成的最大堆。',
        '0 起始下标的左右孩子为 2i+1 与 2i+2。自底向上处理时，当前点的孩子子树已经是堆。',
        '1 4 2 5 3 中，先把下标 1 的 4 与 5 交换。根 1 依次和 5、4 交换，得到 5 4 2 1 3。','从 n/2−1 开始。右孩子可能不存在，取值前先查界。','建堆时间 O(n)，高度越大的节点越少。迭代下沉额外空间 O(1)。',
        [[1,4,2,5,3],*mixed[1:]],heap,'''
for (int i=n/2-1; i>=0; --i) {
    int p=i;
    while (2*p+1<n) {
        int j=2*p+1;
        if (j+1<n && a[j+1]>a[j]) ++j;
        if (a[p]>=a[j]) break;
        int t=a[p]; a[p]=a[j]; a[j]=t;
        p=j;
    }
}
'''+show)
    lab('CH8 第 65–70 页','merge','归并两个有序区间','简单',
        '数组的前 x 项、剩余 n−x 项各自非降序。使用双指针做一次归并。','按非降序输出合并的 n 个元素。',
        '两个指针各指向一段的首个未输出元素。较小者一定是全局剩余最小值；相等时取左边可以保留稳定性。',
        '1 4 7 和 2 4 5 先取 1、2。两个 4 相遇，先左后右。再取 5，最后补 7。','若一段为空，别再访问它的指针，直接输出另一段。','时间 O(n)，直接输出时额外空间 O(1)。',
        [([1,4,7,2,4,5],3),([5],0),([3,4,1,2],2),([-4,1,-5],2),([1,2,3],3),([1,1,1],1)],lambda a,x:sorted(a),'''
int i=0, j=x;
while (i<x || j<n) {
    if (j==n || (i<x && a[i]<=a[j])) printf("%d ",a[i++]);
    else printf("%d ",a[j++]);
}''','第三行给出左段长度 x（0 ≤ x ≤ n）。')
    lab('CH8 第 73–78 页','radix','LSD 基数排序的个位分配','简单',
        '只按十进制个位进行一次稳定的分配与收集。','依次输出 0 到 9 号桶中的所有数，桶内保留输入顺序。',
        '先想象把每个数放进个位对应的队列。固定十个桶时也可逐桶扫描原数组，按出现次序立即输出。',
        '42 31 23 11 15 中，1 号桶为 31、11，2 号桶为 42，接着 23、15。','个位相同不能再按十位排序。稳定性保证后续高位排序不破坏低位顺序。','扫描 10n 次，即 O(n) 时间，额外空间 O(1)。',
        digits,lambda a:sorted(a,key=lambda v:v%10),'''
for (int d=0; d<10; ++d)
    for (int i=0; i<n; ++i)
        if (a[i]%10==d) printf("%d ",a[i]);''',constraint='本题所有元素非负。')
    lab('CH8 第 4–6、89 页','stable','稳定排序后的原始位置','中等',
        '用 1 到 n 表示记录的初始位置。按关键字升序稳定排序，追踪每个记录最初的位置。','按排序后的顺序输出原始位置编号。',
        '建立下标数组，移动下标而保留原数据。比较下标指向的值，严格大于时才移动。','4 1 4 1 排序后，两个 1 来自位置 2、4，两个 4 来自位置 1、3，输出 2 4 1 3。','输出位置从 1 开始。相同元素若交换了先后，数值序列仍有序，但不稳定。','插入排序最坏 O(n²)，保存下标需 O(n) 额外空间。',
        [[4,1,4,1],*mixed[1:]],lambda a:sorted(range(1,len(a)+1),key=lambda i:a[i-1]),'''
int id[128];
for (int i=0; i<n; ++i) {
    int j=i;
    while (j>0 && a[id[j-1]]>a[i]) {
        id[j]=id[j-1]; --j;
    }
    id[j]=i;
}
for (int i=0; i<n; ++i) printf("%d ",id[i]+1);''')
    target='第三行给出查找值 x（−1000 ≤ x ≤ 1000）。'
    search='输入数组已按非降序排列。'
    lab('CH9 第 13–17 页','sentinel','带哨兵的逆向查找','简单',
        '把原表编号为 1 到 n，并在位置 0 放入哨兵 x。从末尾向前逐个比较，直到与 x 相等。','输出停止位置和比较次数，比较哨兵也计一次。',
        '用 i 记录当前逻辑位置。实际数组从 0 开始，位置 i 的值存放在 a[i−1]。i=0 时视为命中哨兵。',
        '1 2 2 2 5 中逆向找 2，先比较位置 5 失败，再在位置 4 命中，输出 4 2。','没有命中真实元素时要比较 n+1 次，不能访问 a[−1]。','最坏 O(n)，额外空间 O(1)。',
        repeated,lambda a,x:[len(a)-([*reversed(a),x].index(x)),[*reversed(a),x].index(x)+1],'''
int i=n;
while (i>0 && a[i-1]!=x) --i;
printf("%d %d",i,n-i+1);''',target)
    lab('CH9 第 20–25 页','binary','折半查找的比较轨迹','简单',
        '在严格递增数组中寻找 x。使用闭区间 [lo,hi]，每次中点向下取整，相等立即停止。','按比较顺序输出访问过的元素值，未命中也只输出轨迹。',
        '每次记录中点值，然后判断保留哪一半。被比较的中点在失败后必须从新区间排除。',
        '1 3 5 7 9 11 中找 9。下标区间 [0,5] 先看 5，再在 [3,5] 看 9，输出 5 9。','区间非空条件是 lo≤hi。输出的是值，不是下标。','查找 O(log n)，额外空间 O(1)。',
        ordered,trace,'''
int lo=0, hi=n-1;
while (lo<=hi) {
    int m=lo+(hi-lo)/2;
    printf("%d ",a[m]);
    if (a[m]==x) break;
    if (a[m]<x) lo=m+1;
    else hi=m-1;
}''',target,'原表严格递增。')
    lab('CH9 第 20–25 页','lower','第一个不小于目标的下标','中等',
        '在非降序数组中找第一个大于等于 x 的位置。位置从 0 开始。','输出下标。若全部小于 x，输出 n。',
        '维护左闭右开范围 [l,r)。l 左边都小于 x，r 开始都大于等于 x。中点满足条件时保留它作为右边界。',
        '1 2 2 2 5 中找 2。中点下标先后是 2、1、0，边界最后在 1 相遇。','命中不能直接返回，否则可能错过更靠左的相等值。','查找 O(log n)，额外空间 O(1)。',
        repeated,bisect_left,'''
int l=0, r=n;
while (l<r) {
    int m=l+(r-l)/2;
    if (a[m]<x) l=m+1;
    else r=m;
}
printf("%d",l);''',target,search)
    lab('CH9 第 20–25 页','frequency','两次折半统计重复次数','中等',
        '对非降序表做两次边界查找，统计 x 的出现次数。','输出出现次数。未出现时输出 0。',
        '左边界找首个 ≥x 的位置，右边界找首个 >x 的位置。两者之差就是区间长度。',
        '在 1 2 2 2 5 中，2 的下界为 1，上界为 4，次数为 4−1=3。','若 x 不在表中，两次边界相同，不需要对 n 下标解引用。','两次查找共 O(log n)，额外空间 O(1)。',
        repeated,lambda a,x:a.count(x),'''
int bound[2];
for (int side=0; side<2; ++side) {
    int l=0, r=n;
    while (l<r) {
        int m=l+(r-l)/2;
        if (a[m]<x || (side && a[m]==x)) l=m+1;
        else r=m;
    }
    bound[side]=l;
}
printf("%d",bound[1]-bound[0]);''',target,search)
    lab('CH9 第 27–29 页','block','分块查找的比较次数','中等',
        '每 3 项一块，最后一块可以更短。块内无序，前块所有数严格小于后块所有数。顺序检查已知的块最大值，在首个最大值 ≥x 的块内从前向后查找，命中即停。',
        '输出索引比较次数与块内比较次数之和。构建索引不计，无候选块则只计索引比较。',
        '按块比较最大值，跳过必然不含目标的块。找到候选后只能搜这一块，查不到就结束。','3 1 2 | 7 5 6 | 9 中找 5。比较最大值 3、7 后定位第二块，再查 7、5，共 4 次。',
        '命中某块的最大值仍需查原表。最后一块的右端点不能超过 n。','已有索引时查找 O(块数+块长)，本实现边建边查共 O(n)，额外空间 O(1)。',
        [([3,1,2,7,5,6,9],5),([1],4),([4,2,3,7],7),([2,1,4,7],3),([2,3,1],2),([2,1,3,6,5],7)],block,'''
int count=0;
for (int i=0; i<n; i+=3) {
    int e=i+3<n ? i+3 : n;
    int max=a[i];
    for (int j=i+1; j<e; ++j) if (a[j]>max) max=a[j];
    ++count;
    if (max<x) continue;
    for (int j=i; j<e; ++j) {
        ++count;
        if (a[j]==x) break;
    }
    break;
}
printf("%d",count);''',target)
    lab('CH9 第 34–43 页','btree','五阶 B 树的结点分裂','中等',
        '五阶 B 树的一个叶结点已有四个递增关键字。插入一个不同的新关键字 x 后结点溢出，提升中位关键字并分裂。','依次输出提升值、左结点的两个关键字、右结点的两个关键字。',
        '五阶表示至多五个孩子、四个关键字。临时插入第五个键后，排序下标 2 的键进入父结点。','2 3 5 7 插入 6 后为 2 3 5 6 7。提升 5，左侧留 2 3，右侧留 6 7。',
        '提升的键不能再保留在任一子结点。','固定五阶时为 O(1)，推广到 m 阶则插入移动需 O(m)。',
        [([2,3,5,7],6),([1,2,3,4],0),([1,2,3,4],5),([-9,-5,1,2],-3),([0,2,4,6],1),([0,2,4,9],7)],
        lambda a,x:(lambda t:[t[2],t[0],t[1],t[3],t[4]])(sorted(a+[x])),'''
int j=n;
while (j>0 && a[j-1]>x) {
    a[j]=a[j-1]; --j;
}
a[j]=x;
printf("%d %d %d %d %d",a[2],a[0],a[1],a[3],a[4]);''','第三行给出新关键字 x（−1000 ≤ x ≤ 1000）。','本题 n=4，五个键互不相同。')
    hcond='1 ≤ n ≤ 11，各关键字非负且互异。'
    for slug,slides,title,desc,rule,demo,trap in [
        ('linear','68–70','线性探测的落位序列','冲突时每次向后走一格并循环回绕。',
         '用占用标记区分空位与值 0。从 x mod 11 开始找第一个未占位置，写入后保留占用标记。',
         '10 在槽 10。21 也从 10 开始，绕回槽 0。32 探测 10、0、1，最后键 0 落在 2。','槽位编号是 0 到 10，每次前进都要取模。'),
        ('double','73–75','再散列的探测序列','冲突时每次前进 1+(x mod 9) 格并取模 11。',
         '同一个关键字的步长固定。表长 11 是素数，1 到 9 的步长与它互素，因此能遍历整张表。',
         '10 占槽 10。21 的步长为 4，落到 (10+4) mod 11=3。32 步长为 6，落到 5。0 直接落到 0。','步长由原关键字计算，不能在每次碰撞后按新槽号重算。'),
        ('asl','81–84','成功查找的总探测次数','用线性探测，每次向后走一格并循环回绕。建表后逐个成功查找所有关键字。',
         '无删除时，每个键的成功查找路径等于它的插入探测路径。逐次累计访问过的槽数，就得到了等概率 ASL 的分子。',
         '10、21、32、0 的成功查找分别探测 1、2、3、3 次，总数 9。若求等概率平均值，再除以 4。','要包含最后命中槽的一次，不能只统计冲突次数。')]:
        count=slug=='asl'
        double=slug=='double'
        code='int used[11]={0}, total=0;\nfor (int i=0; i<n; ++i) {\n    int j=a[i]%11, step='
        code+=('1+a[i]%9' if double else '1')+';\n'
        code+='''    while (used[j]) {
        j=(j+step)%11;
        ++total;
    }
    used[j]=1;
    ++total;
'''
        code+=('}\nprintf("%d",total);' if count else '    printf("%d ",j);\n}')
        lab('CH9 第 '+slides+' 页',slug,title,'中等',
            '向长度为 11 的空哈希表顺次插入关键字，初始地址 h(x)=x mod 11。'+desc,
            '输出所有成功查找的探测次数之和。' if count else '按输入顺序输出每个键最终所在的槽号（从 0 开始）。',
            rule,demo,trap,'每次最多探测 11 格。一般表长为 m 时最坏 O(nm)，额外空间 O(m)。',hashes,
            lambda a:hash_insert(a,double,count),code,constraint=hcond)
    lab('CH9 第 77–80 页','chain','链地址法的最长链','简单',
        '把每个关键字放进编号为 x mod 5 的链中。每条记录各占一个结点。','输出五条链中的最大结点数。',
        '只问长度，无需真的创建结点。用五个计数器保存各链的当前长度，每插入一个键就更新最大值。',
        '10 21 32 0 的桶编号为 0、1、2、0，长度为 2、1、1、0、0，最大为 2。','冲突后仍留在原桶。若把冲突键放入下一个桶，就变成开放定址法了。','时间 O(n)，额外空间为 5 个计数器，即 O(1)。',
        hashes,lambda a:max(sum(x%5==i for x in a) for i in range(5)),'''
int len[5]={0}, best=0;
for (int i=0; i<n; ++i) {
    int v=++len[a[i]%5];
    if (v>best) best=v;
}
printf("%d",best);''',constraint='所有关键字非负。')
    return out

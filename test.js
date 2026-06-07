const RPNCalculator = require('./src/rpn-calculator');
const ASTDrawer = require('./src/ast-drawer');
const HistoryManager = require('./src/history-manager');
const fs = require('fs');
const path = require('path');

const testHistoryFile = path.join(__dirname, '.test_history.json');

function cleanUp() {
  if (fs.existsSync(testHistoryFile)) {
    fs.unlinkSync(testHistoryFile);
  }
}

function runTests() {
  console.log('=== RPN 计算器单元测试 ===\n');
  
  let passed = 0;
  let failed = 0;
  
  function test(name, fn) {
    try {
      fn();
      console.log(`✓ ${name}`);
      passed++;
    } catch (err) {
      console.log(`✗ ${name}: ${err.message}`);
      failed++;
    }
  }
  
  function assertEqual(actual, expected, msg = '') {
    if (Math.abs(actual - expected) > 0.0001) {
      throw new Error(`${msg} 期望 ${expected}, 实际 ${actual}`);
    }
  }
  
  function assert(condition, msg = '') {
    if (!condition) {
      throw new Error(msg || '断言失败');
    }
  }
  
  const calc = new RPNCalculator();
  
  test('基本运算: 3 4 + = 7', () => {
    calc.clear();
    const result = calc.evaluate('3 4 +');
    assertEqual(result.stack[0], 7);
  });
  
  test('基本运算: 10 4 - = 6', () => {
    calc.clear();
    const result = calc.evaluate('10 4 -');
    assertEqual(result.stack[0], 6);
  });
  
  test('基本运算: 5 3 * = 15', () => {
    calc.clear();
    const result = calc.evaluate('5 3 *');
    assertEqual(result.stack[0], 15);
  });
  
  test('基本运算: 20 4 / = 5', () => {
    calc.clear();
    const result = calc.evaluate('20 4 /');
    assertEqual(result.stack[0], 5);
  });
  
  test('基本运算: 2 3 ^ = 8', () => {
    calc.clear();
    const result = calc.evaluate('2 3 ^');
    assertEqual(result.stack[0], 8);
  });
  
  test('复杂表达式: 5 3 4 + * = 35', () => {
    calc.clear();
    const result = calc.evaluate('5 3 4 + *');
    assertEqual(result.stack[0], 35);
  });
  
  test('科学函数: 16 sqrt = 4', () => {
    calc.clear();
    const result = calc.evaluate('16 sqrt');
    assertEqual(result.stack[0], 4);
  });
  
  test('科学函数: 0 sin = 0', () => {
    calc.clear();
    const result = calc.evaluate('0 sin');
    assertEqual(result.stack[0], 0);
  });
  
  test('科学函数: 1 ln = 0', () => {
    calc.clear();
    const result = calc.evaluate('1 ln');
    assertEqual(result.stack[0], 0);
  });
  
  test('常量: pi', () => {
    calc.clear();
    const result = calc.evaluate('pi');
    assertEqual(result.stack[0], Math.PI);
  });
  
  test('常量: e', () => {
    calc.clear();
    const result = calc.evaluate('e');
    assertEqual(result.stack[0], Math.E);
  });
  
  test('变量存储和读取', () => {
    calc.clear();
    calc.evaluate('5 -> x');
    calc.evaluate('x 3 +');
    const stack = calc.getStack();
    assertEqual(stack[stack.length - 1], 8);
  });
  
  test('自定义函数: 平方函数', () => {
    calc.clear();
    calc.evaluate('def sq 1 x x x *');
    const result = calc.evaluate('5 sq');
    assertEqual(result.stack[result.stack.length - 1], 25);
  });
  
  test('自定义函数: 加法函数', () => {
    calc.clear();
    calc.evaluate('def add2 2 a b a b +');
    const result = calc.evaluate('3 7 add2');
    assertEqual(result.stack[result.stack.length - 1], 10);
  });
  
  test('栈操作: 多个值入栈', () => {
    calc.clear();
    calc.evaluate('1 2 3 4 5');
    const stack = calc.getStack();
    assert(stack.length === 5, `栈长度应为5, 实际${stack.length}`);
    assertEqual(stack[0], 1);
    assertEqual(stack[4], 5);
  });
  
  test('清空栈', () => {
    calc.clear();
    calc.evaluate('1 2 3');
    calc.clear();
    const stack = calc.getStack();
    assert(stack.length === 0, '栈应为空');
  });
  
  console.log('\n=== AST 绘制测试 ===\n');
  
  const drawer = new ASTDrawer();
  
  test('构建简单AST', () => {
    calc.clear();
    const result = calc.evaluate('3 4 +');
    const ast = drawer.buildAST(result.operations);
    assert(ast !== null, 'AST不应为空');
    assert(ast.type === 'operator', '根节点应为运算符');
    assert(ast.op === '+', '运算符应为+');
  });
  
  test('绘制紧凑AST', () => {
    calc.clear();
    const result = calc.evaluate('3 4 5 + *');
    const lines = drawer.drawCompact(result.operations);
    assert(lines.length > 0, '应返回绘制的行');
    console.log('  AST输出:');
    lines.forEach(line => console.log(`    ${line}`));
  });
  
  test('绘制图形AST', () => {
    calc.clear();
    const result = calc.evaluate('5 3 4 + *');
    const lines = drawer.draw(result.operations, 60, 20);
    assert(lines.length > 0, '应返回绘制的行');
    console.log('  图形AST输出:');
    lines.forEach(line => console.log(`    ${line || ' '}`));
  });
  
  console.log('\n=== 历史记录测试 ===\n');
  
  cleanUp();
  const history = new HistoryManager(testHistoryFile);
  
  test('添加历史记录', () => {
    const entry = history.add('3 4 +', 7);
    assert(entry.id === 1, 'ID应为1');
    assert(entry.command === '3 4 +', '命令不匹配');
    assert(entry.result === 7, '结果不匹配');
  });
  
  test('获取历史记录', () => {
    history.add('5 3 *', 15);
    const entry = history.get(2);
    assert(entry !== null, '应找到记录');
    assert(entry.command === '5 3 *', '命令不匹配');
  });
  
  test('获取所有历史记录', () => {
    const all = history.getAll();
    assert(all.length === 2, `应有2条记录, 实际${all.length}`);
  });
  
  test('执行历史记录', () => {
    const cmd = history.executeHistory(1);
    assert(cmd === '3 4 +', '命令不匹配');
  });
  
  test('!n 格式解析', () => {
    const input = '!2';
    const n = parseInt(input.substring(1));
    assert(n === 2, '应解析为2');
  });
  
  test('搜索历史记录', () => {
    const results = history.search('*');
    assert(results.length === 1, `应找到1条记录, 实际${results.length}`);
  });
  
  test('清空历史记录', () => {
    history.clear();
    assert(history.getCount() === 0, '历史记录应为空');
  });
  
  cleanUp();
  
  console.log('\n=== 综合测试 ===\n');
  
  test('完整流程: 定义函数 -> 存储变量 -> 计算', () => {
    const c = new RPNCalculator();
    c.evaluate('def sq 1 x x x *');
    c.evaluate('5 -> a');
    c.evaluate('a sq');
    const stack = c.getStack();
    assertEqual(stack[stack.length - 1], 25);
    console.log('  栈内容:', stack);
    console.log('  变量:', c.getVariables());
    console.log('  函数:', Object.keys(c.getFunctions()));
  });
  
  test('包含变量的复杂表达式', () => {
    const c = new RPNCalculator();
    c.evaluate('10 -> r');
    c.evaluate('pi r r * *');
    const stack = c.getStack();
    assertEqual(stack[stack.length - 1], Math.PI * 100);
  });
  
  console.log(`\n=== 测试完成: ${passed} 通过, ${failed} 失败 ===`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

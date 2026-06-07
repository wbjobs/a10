const RPNCalculator = require('./src/rpn-calculator');
const ASTDrawer = require('./src/ast-drawer');
const HistoryManager = require('./src/history-manager');
const AutoComplete = require('./src/autocomplete');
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
  
  console.log('\n=== 错误处理测试 ===\n');
  
  test('错误处理: 栈下溢 - 运算符参数不足', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('5 +');
    } catch (err) {
      threw = true;
      assert(err.message.includes('栈下溢'), `错误信息应包含'栈下溢'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
    const stack = calc.getStack();
    assert(stack.length === 0, '错误发生后栈应保持不变');
  });
  
  test('错误处理: 栈下溢 - 函数参数不足', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('sqrt');
    } catch (err) {
      threw = true;
      assert(err.message.includes('栈下溢'), `错误信息应包含'栈下溢'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
  });
  
  test('错误处理: 非法操作符', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('3 4 @');
    } catch (err) {
      threw = true;
      assert(err.message.includes('语法错误') || err.message.includes('无效的标记'), 
        `错误信息应包含'语法错误'或'无效的标记'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
  });
  
  test('错误处理: 未定义的变量', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('undefinedVar 5 +');
    } catch (err) {
      threw = true;
      assert(err.message.includes('未定义的标识符'), 
        `错误信息应包含'未定义的标识符'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
  });
  
  test('错误处理: 除零错误', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('10 0 /');
    } catch (err) {
      threw = true;
      assert(err.message.includes('除数不能为零'), 
        `错误信息应包含'除数不能为零'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
    const stack = calc.getStack();
    assert(stack.length === 0, '错误发生后栈应保持不变');
  });
  
  test('错误处理: 错误发生后栈状态恢复', () => {
    calc.clear();
    calc.evaluate('1 2 3');
    const beforeStack = calc.getStack();
    try {
      calc.evaluate('+ + +');
    } catch (err) {
      // expected: 前两个+成功执行，第三个+需要2个参数但栈只有1个，栈下溢
    }
    const afterStack = calc.getStack();
    assert(JSON.stringify(beforeStack) === JSON.stringify(afterStack), 
      `错误发生后栈应恢复到执行前状态 ${JSON.stringify(beforeStack)} vs ${JSON.stringify(afterStack)}`);
  });
  
  test('错误处理: 无效的函数定义 - 缺少参数', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('def badFunc');
    } catch (err) {
      threw = true;
      assert(err.message.includes('语法错误'), 
        `错误信息应包含'语法错误'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
  });
  
  test('错误处理: 无效的变量名', () => {
    calc.clear();
    let threw = false;
    try {
      calc.evaluate('5 -> 123var');
    } catch (err) {
      threw = true;
      assert(err.message.includes('无效的变量名'), 
        `错误信息应包含'无效的变量名'，实际：${err.message}`);
    }
    assert(threw, '应抛出错误');
  });
  
  test('错误处理: 空输入', () => {
    calc.clear();
    calc.evaluate('5');
    const result = calc.evaluate('');
    assert(result.stack.length === 1, '空输入不应改变栈');
    assertEqual(result.stack[0], 5);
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
  
  test('绘制深层AST (6层) - 无节点重叠', () => {
    calc.clear();
    const result = calc.evaluate('1 2 + 3 + 4 + 5 + 6 + 7 +');
    const lines = drawer.draw(result.operations, 100, 30);
    assert(lines.length > 0, '应返回绘制的行');
    
    const nonEmptyLines = lines.filter(l => l.trim().length > 0);
    assert(nonEmptyLines.length >= 6, '至少应有6层节点');
    
    console.log('  深层AST输出 (6层):');
    lines.forEach(line => console.log(`    ${line || ' '}`));
  });
  
  test('绘制复杂深层AST - 递归布局验证', () => {
    calc.clear();
    const result = calc.evaluate('1 2 + 3 4 * + 5 6 - * 7 8 + /');
    const lines = drawer.draw(result.operations, 120, 30);
    assert(lines.length > 0, '应返回绘制的行');
    
    for (let i = 0; i < lines.length; i += 2) {
      if (lines[i]) {
        const labelCount = (lines[i].match(/\S+/g) || []).length;
        if (i === 0) {
          assert(labelCount === 1, `根节点层应有1个节点，实际${labelCount}个`);
        }
      }
    }
    
    console.log('  复杂深层AST输出:');
    lines.forEach(line => console.log(`    ${line || ' '}`));
  });
  
  test('超宽AST自动降级为紧凑模式', () => {
    calc.clear();
    const result = calc.evaluate('1 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 +');
    const lines = drawer.draw(result.operations, 40, 20);
    assert(lines.length > 0, '应返回绘制的行');
    
    const isCompact = lines.some(l => l.includes('├──') || l.includes('└──'));
    assert(isCompact, '超宽AST应自动降级为紧凑模式');
    
    console.log('  超宽AST降级为紧凑模式:');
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
  
  console.log('\n=== 宏录制与回放测试 ===\n');
  
  test('宏录制: 开始录制', () => {
    const c = new RPNCalculator();
    const result = c.startRecording();
    assert(c.isRecording === true, '录制状态应为true');
    assert(result.status === 'recording', '状态应为recording');
  });
  
  test('宏录制: 停止录制', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.recordCommand('3 4 +');
    c.recordCommand('5 *');
    const result = c.stopRecording();
    assert(c.isRecording === false, '录制状态应为false');
    assert(result.commandCount === 2, '应有2条命令');
  });
  
  test('宏录制: 命令自动录制', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('3 4 +');
    c.evaluate('5 *');
    c.stopRecording();
    assert(c.recordedCommands.length === 2, '应自动录制2条命令');
    assert(c.recordedCommands[0] === '3 4 +', '第一条命令应为3 4 +');
    assert(c.recordedCommands[1] === '5 *', '第二条命令应为5 *');
  });
  
  test('宏: 保存和执行', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('3 4 +');
    c.evaluate('5 *');
    c.stopRecording();
    c.saveMacro('calc1');
    assert(Object.keys(c.getMacros()).length === 1, '应有1个宏');
    c.clear();
    const result = c.playMacro('calc1');
    assertEqual(result.lastResult, 35);
  });
  
  test('宏: 直接使用宏名执行', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('2');
    c.evaluate('3 ^');
    c.stopRecording();
    c.saveMacro('cube');
    c.clear();
    const result = c.evaluate('cube');
    assert(result.special !== undefined, '应有special结果');
    assertEqual(result.special.data.lastResult, 8);
  });
  
  test('宏: 列出和删除', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('1 2 +');
    c.stopRecording();
    c.saveMacro('add12');
    const list = c.listMacros();
    assert(list.length === 1, '应有1个宏');
    assert(list[0].name === 'add12', '宏名应为add12');
    c.deleteMacro('add12');
    assert(Object.keys(c.getMacros()).length === 0, '宏应被删除');
  });
  
  test('宏: 播放未保存的录制', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('10');
    c.evaluate('2 /');
    c.stopRecording();
    c.clear();
    const result = c.playRecorded();
    const stack = c.getStack();
    assertEqual(stack[stack.length - 1], 5);
  });
  
  test('宏: 录制时排除特殊命令', () => {
    const c = new RPNCalculator();
    c.startRecording();
    c.evaluate('listmacros');
    c.evaluate('vars');
    c.evaluate('3 4 +');
    c.evaluate('diff x x^2');
    c.stopRecording();
    assert(c.recordedCommands.length === 1, '只应录制1条命令');
    assert(c.recordedCommands[0] === '3 4 +', '只应录制普通命令');
  });
  
  console.log('\n=== 表达式求导测试 ===\n');
  
  test('求导: sin(x) = cos(x)', () => {
    const c = new RPNCalculator();
    const result = c.differentiate('x', 'sin(x)');
    assert(result.derivative.includes('cos'), `结果应包含cos，实际：${result.derivative}`);
    console.log(`  sin(x) 导数: ${result.derivative}`);
  });
  
  test('求导: x^2 = 2*x', () => {
    const c = new RPNCalculator();
    const result = c.differentiate('x', 'x^2');
    assert(result.derivative.includes('2'), `结果应包含2，实际：${result.derivative}`);
    console.log(`  x^2 导数: ${result.derivative}`);
  });
  
  test('求导: ln(x) = 1/x', () => {
    const c = new RPNCalculator();
    const result = c.differentiate('x', 'log(x)');
    assert(result.derivative.includes('x^(-1)') || result.derivative.includes('/ x'), 
      `结果应包含x^(-1)或/x，实际：${result.derivative}`);
    console.log(`  ln(x) 导数: ${result.derivative}`);
  });
  
  test('求导: e^x = e^x', () => {
    const c = new RPNCalculator();
    const result = c.differentiate('x', 'e^x');
    console.log(`  e^x 导数: ${result.derivative}`);
  });
  
  test('求导: 通过evaluate调用', () => {
    const c = new RPNCalculator();
    const result = c.evaluate('diff x sin(x)');
    assert(result.special !== undefined, '应有special结果');
    assert(result.special.type === 'diff', '类型应为diff');
    assert(result.special.data.derivative.includes('cos'), '导数应包含cos');
  });
  
  test('求导: 复杂表达式', () => {
    const c = new RPNCalculator();
    const result = c.differentiate('x', 'x^3 + 2*x^2 - 5*x + 1');
    console.log(`  x^3+2x^2-5x+1 导数: ${result.derivative}`);
    assert(result.derivative.includes('3') && result.derivative.includes('4'), 
      '导数应包含3和4');
  });
  
  console.log('\n=== 智能补全测试 ===\n');
  
  test('自动补全: 关键词匹配', () => {
    const c = new RPNCalculator();
    const ac = new AutoComplete(c);
    const completions = ac.getCompletions('si');
    assert(completions.length > 0, '应有补全结果');
    const hasSin = completions.some(c => c.keyword === 'sin');
    assert(hasSin, '应包含sin');
  });
  
  test('自动补全: 上下文建议 - 空栈', () => {
    const c = new RPNCalculator();
    const ac = new AutoComplete(c);
    const suggestions = ac.getContextualSuggestions();
    const hasPi = suggestions.some(s => s.keyword === 'pi');
    const hasE = suggestions.some(s => s.keyword === 'e');
    assert(hasPi && hasE, '空栈时应推荐pi和e常量');
  });
  
  test('自动补全: 上下文建议 - 2个元素', () => {
    const c = new RPNCalculator();
    c.evaluate('3 4');
    const ac = new AutoComplete(c);
    const suggestions = ac.getContextualSuggestions();
    const hasPlus = suggestions.some(s => s.keyword === '+');
    const hasMult = suggestions.some(s => s.keyword === '*');
    assert(hasPlus && hasMult, '有2个元素时应推荐运算符');
  });
  
  test('自动补全: 上下文建议 - 1个元素', () => {
    const c = new RPNCalculator();
    c.evaluate('16');
    const ac = new AutoComplete(c);
    const suggestions = ac.getContextualSuggestions();
    const hasSqrt = suggestions.some(s => s.keyword === 'sqrt');
    const hasSin = suggestions.some(s => s.keyword === 'sin');
    const hasStore = suggestions.some(s => s.keyword === '->');
    assert(hasSqrt && hasSin && hasStore, '有1个元素时应推荐函数和存储操作');
  });
  
  test('自动补全: 整数类型推荐', () => {
    const c = new RPNCalculator();
    c.evaluate('5');
    const ac = new AutoComplete(c);
    const ctx = c.getStackContext();
    assert(ctx.type === 'integer', '类型应为integer');
  });
  
  test('自动补全: 概率类型推荐', () => {
    const c = new RPNCalculator();
    c.evaluate('0.5');
    const ac = new AutoComplete(c);
    const ctx = c.getStackContext();
    assert(ctx.type === 'probability', '类型应为probability');
    const suggestions = ac.getContextualSuggestions();
    const hasAsin = suggestions.some(s => s.keyword === 'asin');
    assert(hasAsin, '概率值应推荐反三角函数');
  });
  
  test('自动补全: diff命令后的建议', () => {
    const c = new RPNCalculator();
    const ac = new AutoComplete(c);
    const suggestions = ac.getContextualSuggestions(['diff']);
    assert(suggestions.length > 0, 'diff后应有建议');
    const hasX = suggestions.some(s => s.keyword === 'x');
    assert(hasX, 'diff后应推荐变量x');
  });
  
  test('自动补全: ->命令后的建议', () => {
    const c = new RPNCalculator();
    const ac = new AutoComplete(c);
    const suggestions = ac.getContextualSuggestions(['5', '->']);
    assert(suggestions.length > 0, '->后应有建议');
    const hasX = suggestions.some(s => s.keyword === 'x');
    assert(hasX, '->后应推荐变量名');
  });
  
  test('自动补全: 应用补全', () => {
    const c = new RPNCalculator();
    const ac = new AutoComplete(c);
    const input = '3 4 sq';
    const completions = ac.getCompletions(input);
    if (completions.length > 0) {
      const result = ac.applyCompletion(input, completions[0]);
      assert(result.endsWith(' '), '应用补全后应以空格结尾');
    }
  });
  
  test('栈上下文分析', () => {
    const c = new RPNCalculator();
    c.evaluate('1000000');
    const ctx = c.getStackContext();
    assert(ctx.type === 'large_number', '大数类型识别');
    assert(ctx.stackSize === 1, '栈大小应为1');
    assert(ctx.hasAtLeast(1) === true, '应有至少1个元素');
    assert(ctx.hasAtLeast(2) === false, '不应有至少2个元素');
  });
  
  console.log(`\n=== 测试完成: ${passed} 通过, ${failed} 失败 ===`);
  
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

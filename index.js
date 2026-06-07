const blessed = require('blessed');
const RPNCalculator = require('./src/rpn-calculator');
const ASTDrawer = require('./src/ast-drawer');
const HistoryManager = require('./src/history-manager');

const screen = blessed.screen({
  smartCSR: true,
  title: 'RPN Calculator',
  fullUnicode: true
});

const calc = new RPNCalculator();
const astDrawer = new ASTDrawer();
const history = new HistoryManager();
let currentOperations = [];

screen.key(['escape', 'q', 'C-c'], function(ch, key) {
  return process.exit(0);
});

const mainBox = blessed.box({
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  style: {
    bg: '#1a1a2e'
  }
});

const titleBar = blessed.box({
  top: 0,
  left: 0,
  width: '100%',
  height: 3,
  content: ' {bold}RPN 计算器{/bold} - 逆波兰表示法 | 按 q 或 ESC 退出 | F1 帮助',
  style: {
    bg: '#16213e',
    fg: '#e94560'
  }
});

const leftPanel = blessed.box({
  top: 3,
  left: 0,
  width: '35%',
  height: '70%',
  label: ' {bold}栈{/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#1a1a2e',
    border: {
      fg: '#0f3460'
    },
    label: {
      fg: '#e94560'
    }
  }
});

const stackContent = blessed.box({
  top: 1,
  left: 1,
  width: '100%-2',
  height: '100%-2',
  content: '',
  style: {
    bg: '#1a1a2e',
    fg: '#00fff5'
  },
  tags: true
});

const rightPanel = blessed.box({
  top: 3,
  left: '35%',
  width: '65%',
  height: '70%',
  label: ' {bold}AST 语法树{/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#1a1a2e',
    border: {
      fg: '#0f3460'
    },
    label: {
      fg: '#e94560'
    }
  }
});

const astContent = blessed.box({
  top: 1,
  left: 1,
  width: '100%-2',
  height: '100%-2',
  content: '{gray}输入表达式以显示AST树...{/gray}',
  style: {
    bg: '#1a1a2e',
    fg: '#00ff88'
  },
  tags: true
});

const bottomLeftPanel = blessed.box({
  top: '73%',
  left: 0,
  width: '50%',
  height: '20%',
  label: ' {bold}历史记录 (!n 执行第n条){/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#1a1a2e',
    border: {
      fg: '#0f3460'
    },
    label: {
      fg: '#e94560'
    }
  }
});

const historyContent = blessed.box({
  top: 1,
  left: 1,
  width: '100%-2',
  height: '100%-2',
  content: '{gray}暂无历史记录{/gray}',
  style: {
    bg: '#1a1a2e',
    fg: '#ffd700'
  },
  tags: true,
  scrollable: true,
  alwaysScroll: true
});

const bottomRightPanel = blessed.box({
  top: '73%',
  left: '50%',
  width: '50%',
  height: '20%',
  label: ' {bold}变量 & 函数{/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#1a1a2e',
    border: {
      fg: '#0f3460'
    },
    label: {
      fg: '#e94560'
    }
  }
});

const varsContent = blessed.box({
  top: 1,
  left: 1,
  width: '100%-2',
  height: '100%-2',
  content: '{gray}暂无变量或函数{/gray}',
  style: {
    bg: '#1a1a2e',
    fg: '#ff6b9d'
  },
  tags: true,
  scrollable: true
});

const inputBox = blessed.textbox({
  bottom: 0,
  left: 0,
  width: '100%',
  height: 3,
  inputOnFocus: true,
  border: {
    type: 'line'
  },
  label: ' {bold}输入 (RPN){/bold} ',
  style: {
    bg: '#16213e',
    fg: '#ffffff',
    border: {
      fg: '#e94560'
    },
    label: {
      fg: '#e94560'
    },
    focus: {
      border: {
        fg: '#00fff5'
      }
    }
  }
});

const helpModal = blessed.box({
  top: 'center',
  left: 'center',
  width: '70%',
  height: '70%',
  label: ' {bold}帮助{/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#16213e',
    border: {
      fg: '#e94560'
    },
    label: {
      fg: '#e94560'
    }
  },
  hidden: true,
  scrollable: true,
  keys: true,
  vi: true
});

const helpContent = `
{bold}{#e94560-fg}=== RPN 计算器帮助 ==={/}\n
{bold}{#00fff5-fg}基本操作:{/}
  数字: 直接输入数字入栈
  运算符: + - * / ^ % (弹出两个元素计算后结果入栈)
  例: 3 4 +  =>  7\n
{bold}{#00fff5-fg}科学函数 (单参数):{/}
  sin cos tan asin acos atan
  ln log log2 sqrt exp abs floor ceil round sign
  例: 90 sin  =>  1 (角度)
  例: 16 sqrt  =>  4\n
{bold}{#00fff5-fg}常量:{/}
  pi (π), e (自然对数底)\n
{bold}{#00fff5-fg}变量存储:{/}
  使用: 值 -> 变量名
  例: 5 -> x  (将栈顶5存入变量x)
  使用: x  (将变量x的值入栈)\n
{bold}{#00fff5-fg}自定义函数:{/}
  定义: def 函数名 参数个数 参数名... 函数体
  例: def sq 1 x x x *  (定义平方函数)
  使用: 5 sq  =>  25\n
{bold}{#00fff5-fg}历史记录:{/}
  !n  - 执行历史第n条命令
  例: !3  (执行第3条历史命令)\n
{bold}{#00fff5-fg}特殊命令:{/}
  clear  - 清空栈
  cls    - 清空屏幕输出
  hist   - 显示所有历史记录
  help   - 显示此帮助
  vars   - 显示所有变量和函数\n
{bold}{#ffd700-fg}快捷键:{/}
  F1    - 帮助
  ESC/q - 退出
  ↑/↓   - 浏览历史
  Enter - 执行命令
`;

helpModal.setContent(helpContent);
helpModal.focus();

screen.key('f1', function() {
  helpModal.toggle();
  screen.render();
});

helpModal.key(['escape', 'q'], function() {
  helpModal.hide();
  inputBox.focus();
  screen.render();
});

function formatNumber(num) {
  if (typeof num !== 'number') return String(num);
  if (Number.isInteger(num)) return num.toString();
  return num.toFixed(8).replace(/\.?0+$/, '');
}

function updateStackDisplay() {
  const stack = calc.getStack();
  if (stack.length === 0) {
    stackContent.setContent('{gray}(空栈){/gray}');
  } else {
    let content = '';
    for (let i = stack.length - 1; i >= 0; i--) {
      const idx = stack.length - i;
      content += `{#0f3460-fg}[${idx}]{/} {#00fff5-fg}{bold}${formatNumber(stack[i])}{/bold}{/}\n`;
    }
    stackContent.setContent(content);
  }
}

function updateASTDisplay(operations) {
  if (!operations || operations.length === 0) {
    astContent.setContent('{gray}输入表达式以显示AST树...{/gray}');
    return;
  }
  
  const width = rightPanel.width - 4;
  const height = rightPanel.height - 4;
  const lines = astDrawer.draw(operations, width, height);
  const content = lines.map(line => `{#00ff88-fg}${line}{/}`).join('\n');
  astContent.setContent(content || '{gray}无法绘制AST树{/gray}');
}

function updateHistoryDisplay() {
  const hist = history.getLast(20);
  if (hist.length === 0) {
    historyContent.setContent('{gray}暂无历史记录{/gray}');
  } else {
    let content = '';
    for (let i = hist.length - 1; i >= 0; i--) {
      const entry = hist[i];
      const resultStr = entry.result !== null ? ` = ${formatNumber(entry.result)}` : '';
      content += `{#ffd700-fg}!${entry.id}{/}: {white-fg}${entry.command}{/}${resultStr}\n`;
    }
    historyContent.setContent(content);
  }
}

function updateVarsDisplay() {
  const vars = calc.getVariables();
  const funcs = calc.getFunctions();
  const varKeys = Object.keys(vars);
  const funcKeys = Object.keys(funcs);
  
  if (varKeys.length === 0 && funcKeys.length === 0) {
    varsContent.setContent('{gray}暂无变量或函数{/gray}');
    return;
  }
  
  let content = '';
  
  if (varKeys.length > 0) {
    content += '{bold}{#ff6b9d-fg}变量:{/}\n';
    for (const key of varKeys) {
      content += `  {#ff6b9d-fg}${key}{/} = {white-fg}${formatNumber(vars[key])}{/}\n`;
    }
  }
  
  if (funcKeys.length > 0) {
    if (varKeys.length > 0) content += '\n';
    content += '{bold}{#ff6b9d-fg}函数:{/}\n';
    for (const key of funcKeys) {
      const func = funcs[key];
      content += `  {#ff6b9d-fg}${key}{/}(${func.params.join(', ')}) = ${func.body.join(' ')}\n`;
    }
  }
  
  varsContent.setContent(content);
}

function executeCommand(input) {
  const trimmed = input.trim();
  if (!trimmed) return;
  
  if (trimmed === 'clear') {
    calc.clear();
    currentOperations = [];
    updateStackDisplay();
    updateASTDisplay([]);
    return;
  }
  
  if (trimmed === 'cls') {
    updateStackDisplay();
    updateASTDisplay([]);
    return;
  }
  
  if (trimmed === 'vars') {
    updateVarsDisplay();
    return;
  }
  
  if (trimmed === 'hist') {
    updateHistoryDisplay();
    return;
  }
  
  if (trimmed === 'help') {
    helpModal.show();
    helpModal.focus();
    screen.render();
    return;
  }
  
  if (trimmed.startsWith('!')) {
    const n = parseInt(trimmed.substring(1));
    if (!isNaN(n)) {
      try {
        const histCmd = history.executeHistory(n);
        inputBox.setValue(histCmd);
        screen.render();
        executeCommand(histCmd);
        return;
      } catch (err) {
        inputBox.clearValue();
        inputBox.setValue('');
        screen.render();
        return;
      }
    }
  }
  
  try {
    const result = calc.evaluate(trimmed);
    currentOperations = result.operations;
    
    const stack = result.stack;
    const finalResult = stack.length > 0 ? stack[stack.length - 1] : null;
    
    history.add(trimmed, finalResult);
    
    updateStackDisplay();
    updateASTDisplay(currentOperations);
    updateHistoryDisplay();
    updateVarsDisplay();
  } catch (err) {
    updateStackDisplay();
  }
}

inputBox.on('submit', function(value) {
  executeCommand(value);
  inputBox.clearValue();
  inputBox.focus();
  screen.render();
});

screen.append(mainBox);
mainBox.append(titleBar);
mainBox.append(leftPanel);
leftPanel.append(stackContent);
mainBox.append(rightPanel);
rightPanel.append(astContent);
mainBox.append(bottomLeftPanel);
bottomLeftPanel.append(historyContent);
mainBox.append(bottomRightPanel);
bottomRightPanel.append(varsContent);
screen.append(inputBox);
screen.append(helpModal);

inputBox.focus();
updateStackDisplay();
updateHistoryDisplay();
updateVarsDisplay();

screen.render();

console.log = function() {};

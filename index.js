const blessed = require('blessed');
const RPNCalculator = require('./src/rpn-calculator');
const ASTDrawer = require('./src/ast-drawer');
const HistoryManager = require('./src/history-manager');
const AutoComplete = require('./src/autocomplete');

const screen = blessed.screen({
  smartCSR: true,
  title: 'RPN Calculator',
  fullUnicode: true
});

const calc = new RPNCalculator();
const astDrawer = new ASTDrawer();
const history = new HistoryManager();
const autocomplete = new AutoComplete(calc);
let currentOperations = [];
let currentCompletions = [];
let selectedCompletion = -1;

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
  content: ' {bold}RPN 计算器{/bold} - 逆波兰表示法 | 按 q 或 ESC 退出 | F1 帮助 | Tab 自动补全',
  style: {
    bg: '#16213e',
    fg: '#e94560'
  }
});

const statusBar = blessed.box({
  top: 3,
  left: 0,
  width: '100%',
  height: 2,
  content: '',
  style: {
    bg: '#0f3460',
    fg: '#00fff5'
  },
  tags: true
});

const leftPanel = blessed.box({
  top: 5,
  left: 0,
  width: '35%',
  height: '65%',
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
  top: 5,
  left: '35%',
  width: '65%',
  height: '65%',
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
  top: '70%',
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
  top: '70%',
  left: '50%',
  width: '50%',
  height: '20%',
  label: ' {bold}变量 & 函数 & 宏{/bold} ',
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

const completionPanel = blessed.box({
  bottom: 3,
  left: 0,
  width: '100%',
  height: 8,
  label: ' {bold}智能补全 (Tab 切换, Enter 选择){/bold} ',
  border: {
    type: 'line'
  },
  style: {
    bg: '#16213e',
    border: {
      fg: '#00fff5'
    },
    label: {
      fg: '#00fff5'
    }
  },
  hidden: true,
  tags: true,
  scrollable: true
});

const completionContent = blessed.box({
  top: 1,
  left: 1,
  width: '100%-2',
  height: '100%-2',
  content: '',
  style: {
    bg: '#16213e',
    fg: '#ffffff'
  },
  tags: true
});

completionPanel.append(completionContent);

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

const messageBox = blessed.box({
  top: 'center',
  left: 'center',
  width: '50%',
  height: 'auto',
  border: {
    type: 'line'
  },
  style: {
    bg: '#16213e',
    border: {
      fg: '#e94560'
    }
  },
  hidden: true,
  tags: true,
  content: ''
});

const helpModal = blessed.box({
  top: 'center',
  left: 'center',
  width: '75%',
  height: '80%',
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
{bold}{#ffd700-fg}宏录制与回放:{/}
  record       - 开始录制命令序列
  stop         - 停止录制
  savemacro 名称 - 保存录制的命令为宏
  macro 名称   - 执行指定宏
  play [名称]  - 播放录制的命令或指定宏
  listmacros   - 列出所有宏
  delmacro 名称 - 删除指定宏
  例: record → 3 4 + → 5 * → stop → savemacro calc1 → macro calc1\n
{bold}{#00ff88-fg}表达式求导:{/}
  diff 变量 表达式
  例: diff x sin(x)  => cos(x)
  例: diff x x^2     => 2 * x
  例: diff x ln(x)   => x^(-1)\n
{bold}{#00fff5-fg}历史记录:{/}
  !n  - 执行历史第n条命令
  例: !3  (执行第3条历史命令)\n
{bold}{#ff6b9d-fg}智能补全:{/}
  Tab键 - 显示/切换补全选项
  方向键↑↓ - 在补全列表中选择
  Enter - 选择高亮的补全项
  根据栈顶元素智能推荐操作符\n
{bold}{#00fff5-fg}特殊命令:{/}
  clear  - 清空栈
  cls    - 清空屏幕输出
  hist   - 显示所有历史记录
  help   - 显示此帮助
  vars   - 显示所有变量和函数\n
{bold}{#ffd700-fg}快捷键:{/}
  F1    - 帮助
  ESC/q - 退出
  Tab   - 自动补全
  ↑/↓   - 浏览历史 / 切换补全项
  Enter - 执行命令 / 选择补全项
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

messageBox.key(['escape', 'q', 'enter'], function() {
  messageBox.hide();
  inputBox.focus();
  screen.render();
});

function showMessage(title, content) {
  messageBox.setLabel(` {bold}${title}{/bold} `);
  messageBox.setContent(content);
  messageBox.show();
  messageBox.focus();
  screen.render();
  
  setTimeout(() => {
    messageBox.hide();
    inputBox.focus();
    screen.render();
  }, 3000);
}

function formatNumber(num) {
  if (typeof num !== 'number') return String(num);
  if (Number.isInteger(num)) return num.toString();
  return num.toFixed(8).replace(/\.?0+$/, '');
}

function updateStatusBar() {
  let status = '';
  if (calc.isRecording) {
    status += `{#ff0000-fg}{bold}● 录制中...{/bold}{/} ({#ffd700-fg}${calc.recordedCommands.length}{/} 条命令) `;
  }
  const ctx = calc.getStackContext();
  status += `{#00fff5-fg}栈大小:{/} ${ctx.stackSize} `;
  if (ctx.topElement !== null) {
    status += `{#00ff88-fg}栈顶:{/} ${formatNumber(ctx.topElement)} {#gray-fg}(${ctx.type}){/} `;
  }
  const macros = calc.getMacros();
  const macroCount = Object.keys(macros).length;
  if (macroCount > 0) {
    status += `{#ff6b9d-fg}宏:{/} ${macroCount} `;
  }
  statusBar.setContent(' ' + status);
  screen.render();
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
  updateStatusBar();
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
  const macros = calc.getMacros();
  const varKeys = Object.keys(vars);
  const funcKeys = Object.keys(funcs);
  const macroKeys = Object.keys(macros);
  
  if (varKeys.length === 0 && funcKeys.length === 0 && macroKeys.length === 0) {
    varsContent.setContent('{gray}暂无变量、函数或宏{/gray}');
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
  
  if (macroKeys.length > 0) {
    if (varKeys.length > 0 || funcKeys.length > 0) content += '\n';
    content += '{bold}{#ffd700-fg}宏:{/}\n';
    for (const key of macroKeys) {
      const macro = macros[key];
      content += `  {#ffd700-fg}${key}{/} (${macro.length}条命令): ${macro.join(' ; ')}\n`;
    }
  }
  
  varsContent.setContent(content);
  updateStatusBar();
}

function updateCompletions(input) {
  if (!input || input.length === 0) {
    completionPanel.hide();
    currentCompletions = [];
    selectedCompletion = -1;
    screen.render();
    return;
  }
  
  currentCompletions = autocomplete.getCompletions(input);
  selectedCompletion = -1;
  
  if (currentCompletions.length === 0) {
    completionPanel.hide();
    screen.render();
    return;
  }
  
  showCompletionPanel();
}

function showCompletionPanel() {
  if (currentCompletions.length === 0) return;
  
  const typeColors = {
    operator: '#00fff5',
    function: '#00ff88',
    variable: '#ff6b9d',
    userfunc: '#ff6b9d',
    macro: '#ffd700',
    constant: '#ff00ff',
    store: '#00ff88',
    command: '#e94560',
    vector_op: '#00ff88',
    matrix_op: '#00ff88'
  };
  
  const typeNames = {
    operator: '运算符',
    function: '函数',
    variable: '变量',
    userfunc: '自定义函数',
    macro: '宏',
    constant: '常量',
    store: '存储',
    command: '命令',
    vector_op: '向量运算',
    matrix_op: '矩阵运算',
    expression: '表达式'
  };
  
  let content = '';
  const displayCount = Math.min(currentCompletions.length, 6);
  
  for (let i = 0; i < displayCount; i++) {
    const comp = currentCompletions[i];
    const isSelected = i === selectedCompletion;
    const color = typeColors[comp.type] || '#ffffff';
    const typeName = typeNames[comp.type] || comp.type;
    
    const prefix = isSelected ? '{#0f3460-fg}{reverse}' : '';
    const suffix = isSelected ? '{/reverse}{/}' : '';
    
    content += `${prefix}{#${color.slice(1)}-fg}${comp.keyword.padEnd(12)}{/} {gray-fg}[${typeName}]{/} {white-fg}- ${comp.description}{/}${suffix}\n`;
  }
  
  if (currentCompletions.length > 6) {
    content += `{gray-fg}... 还有 ${currentCompletions.length - 6} 个选项{/}\n`;
  }
  
  content += `{#00fff5-fg}提示:{/} Tab 切换 | ↑↓ 选择 | Enter 应用 | ESC 取消`;
  
  completionContent.setContent(content);
  completionPanel.show();
  screen.render();
}

function applyCompletion() {
  if (selectedCompletion >= 0 && selectedCompletion < currentCompletions.length) {
    const comp = currentCompletions[selectedCompletion];
    const currentValue = inputBox.getValue();
    const newValue = autocomplete.applyCompletion(currentValue, comp);
    inputBox.setValue(newValue);
    inputBox.focus();
    completionPanel.hide();
    currentCompletions = [];
    selectedCompletion = -1;
    screen.render();
    return true;
  }
  return false;
}

function handleSpecialResult(result, trimmed) {
  if (!result.special) return false;
  
  const sp = result.special;
  
  switch (sp.type) {
    case 'record':
      showMessage('宏录制', '{#ff0000-fg}{bold}● 开始录制命令序列{/bold}{/}\n\n输入命令将被录制，输入 "stop" 停止。');
      break;
      
    case 'stop':
      showMessage('宏录制停止', 
        `{#00ff88-fg}{bold}✓ 录制完成{/bold}{/}\n\n` +
        `共录制了 {#ffd700-fg}${sp.data.commandCount}{/} 条命令：\n` +
        sp.data.commands.map((c, i) => `  ${i + 1}. ${c}`).join('\n') +
        `\n\n使用 {#ffd700-fg}savemacro 名称{/} 保存为宏。`
      );
      break;
      
    case 'play':
    case 'macro':
      if (sp.data.macroName) {
        showMessage('宏执行', 
          `{#00ff88-fg}{bold}✓ 宏 "${sp.data.macroName}" 执行完成{/bold}{/}\n\n` +
          `结果: {#00fff5-fg}${formatNumber(sp.data.lastResult)}{/}`
        );
      } else {
        showMessage('录制回放', 
          `{#00ff88-fg}{bold}✓ 录制命令回放完成{/bold}{/}\n\n` +
          `共执行 ${sp.data.operations.length} 个操作。`
        );
      }
      break;
      
    case 'savemacro':
      showMessage('宏保存', 
        `{#00ff88-fg}{bold}✓ 宏 "${sp.data.name}" 已保存{/bold}{/}\n\n` +
        `包含 ${sp.data.commandCount} 条命令。\n` +
        `使用 {#ffd700-fg}macro ${sp.data.name}{/} 执行。`
      );
      break;
      
    case 'listmacros':
      if (sp.data.length === 0) {
        showMessage('宏列表', '{gray}暂无保存的宏{/}');
      } else {
        let content = '{bold}{#ffd700-fg}已保存的宏:{/}\n\n';
        sp.data.forEach(m => {
          content += `  {#ffd700-fg}${m.name}{/} (${m.commandCount}条): ${m.commands.join(' ; ')}\n`;
        });
        showMessage('宏列表', content);
      }
      break;
      
    case 'delmacro':
      showMessage('宏删除', 
        `{#00ff88-fg}{bold}✓ 宏 "${sp.data.name}" 已删除{/bold}{/}`
      );
      break;
      
    case 'diff':
      showMessage('求导结果', 
        `{bold}{#00ff88-fg}求导完成{/}\n\n` +
        `原表达式: {white-fg}${sp.data.original}{/}\n` +
        `对变量 {#ff6b9d-fg}${sp.data.variable}{/} 求导:\n\n` +
        `{#00fff5-fg}{bold}${sp.data.derivative}{/bold}{/}\n\n` +
        `LaTeX: {#ffd700-fg}${sp.data.derivativeLatex}{/}`
      );
      break;
  }
  
  return true;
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
        showMessage('错误', `{#ff0000-fg}{bold}✗ 错误{/bold}{/}\n\n${err.message}`);
        inputBox.clearValue();
        inputBox.setValue('');
        screen.render();
        return;
      }
    }
  }
  
  try {
    const result = calc.evaluate(trimmed);
    
    if (handleSpecialResult(result, trimmed)) {
      currentOperations = result.operations;
      updateStackDisplay();
      updateASTDisplay(currentOperations);
      updateHistoryDisplay();
      updateVarsDisplay();
      return;
    }
    
    currentOperations = result.operations;
    
    const stack = result.stack;
    const finalResult = stack.length > 0 ? stack[stack.length - 1] : null;
    
    history.add(trimmed, finalResult);
    
    updateStackDisplay();
    updateASTDisplay(currentOperations);
    updateHistoryDisplay();
    updateVarsDisplay();
  } catch (err) {
    showMessage('错误', `{#ff0000-fg}{bold}✗ 错误{/bold}{/}\n\n${err.message}`);
    updateStackDisplay();
  }
}

inputBox.on('submit', function(value) {
  if (completionPanel.visible && selectedCompletion >= 0) {
    applyCompletion();
    return;
  }
  executeCommand(value);
  inputBox.clearValue();
  inputBox.focus();
  completionPanel.hide();
  currentCompletions = [];
  selectedCompletion = -1;
  screen.render();
});

inputBox.on('keypress', function(ch, key) {
  if (key.name === 'tab') {
    key.preventDefault();
    if (currentCompletions.length > 0) {
      selectedCompletion = (selectedCompletion + 1) % Math.min(currentCompletions.length, 6);
      showCompletionPanel();
    } else {
      updateCompletions(inputBox.getValue());
    }
    return;
  }
  
  if (key.name === 'escape' && completionPanel.visible) {
    completionPanel.hide();
    currentCompletions = [];
    selectedCompletion = -1;
    screen.render();
    return;
  }
  
  if (completionPanel.visible && currentCompletions.length > 0) {
    if (key.name === 'up') {
      key.preventDefault();
      selectedCompletion = selectedCompletion <= 0 ? Math.min(currentCompletions.length - 1, 5) : selectedCompletion - 1;
      showCompletionPanel();
      return;
    }
    if (key.name === 'down') {
      key.preventDefault();
      selectedCompletion = (selectedCompletion + 1) % Math.min(currentCompletions.length, 6);
      showCompletionPanel();
      return;
    }
  }
  
  setTimeout(() => {
    const value = inputBox.getValue();
    updateCompletions(value);
  }, 10);
});

screen.append(mainBox);
mainBox.append(titleBar);
mainBox.append(statusBar);
mainBox.append(leftPanel);
leftPanel.append(stackContent);
mainBox.append(rightPanel);
rightPanel.append(astContent);
mainBox.append(bottomLeftPanel);
bottomLeftPanel.append(historyContent);
mainBox.append(bottomRightPanel);
bottomRightPanel.append(varsContent);
screen.append(completionPanel);
screen.append(inputBox);
screen.append(helpModal);
screen.append(messageBox);

inputBox.focus();
updateStackDisplay();
updateHistoryDisplay();
updateVarsDisplay();
updateStatusBar();

screen.render();

console.log = function() {};

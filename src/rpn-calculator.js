const math = require('mathjs');

class RPNCalculator {
  constructor() {
    this.stack = [];
    this.variables = {};
    this.functions = {};
    this.macros = {};
    this.isRecording = false;
    this.recordedCommands = [];
    this.sciFunctions = {
      'sin': Math.sin,
      'cos': Math.cos,
      'tan': Math.tan,
      'asin': Math.asin,
      'acos': Math.acos,
      'atan': Math.atan,
      'ln': Math.log,
      'log': Math.log10,
      'log2': Math.log2,
      'sqrt': Math.sqrt,
      'exp': Math.exp,
      'abs': Math.abs,
      'floor': Math.floor,
      'ceil': Math.ceil,
      'round': Math.round,
      'sign': Math.sign,
      'pi': () => Math.PI,
      'e': () => Math.E
    };
    this.validOperators = ['+', '-', '*', '/', '^', '%'];
    this.specialCommands = ['record', 'stop', 'play', 'savemacro', 'macro', 'listmacros', 'delmacro', 'diff', 'clear', 'cls', 'vars', 'hist', 'help'];
  }

  parse(input) {
    const tokens = input.trim().split(/\s+/).filter(t => t.length > 0);
    return tokens;
  }

  _validateTokens(tokens) {
    if (tokens.length === 0) return;
    
    const firstToken = tokens[0];
    
    if (firstToken === 'record') {
      if (tokens.length > 1) {
        throw new Error(`语法错误: 'record' 不需要参数`);
      }
      return;
    }
    
    if (firstToken === 'stop') {
      if (tokens.length > 1) {
        throw new Error(`语法错误: 'stop' 不需要参数`);
      }
      return;
    }
    
    if (firstToken === 'play') {
      return;
    }
    
    if (firstToken === 'savemacro') {
      if (tokens.length !== 2) {
        throw new Error(`语法错误: 'savemacro' 需要宏名参数`);
      }
      if (!this._isValidIdentifier(tokens[1])) {
        throw new Error(`语法错误: 无效的宏名 '${tokens[1]}'`);
      }
      return;
    }
    
    if (firstToken === 'macro') {
      if (tokens.length !== 2) {
        throw new Error(`语法错误: 'macro' 需要宏名参数`);
      }
      if (!this.macros.hasOwnProperty(tokens[1]) && !this._isValidIdentifier(tokens[1])) {
        throw new Error(`语法错误: 无效的宏名 '${tokens[1]}'`);
      }
      return;
    }
    
    if (firstToken === 'listmacros') {
      if (tokens.length > 1) {
        throw new Error(`语法错误: 'listmacros' 不需要参数`);
      }
      return;
    }
    
    if (firstToken === 'delmacro') {
      if (tokens.length !== 2) {
        throw new Error(`语法错误: 'delmacro' 需要宏名参数`);
      }
      return;
    }
    
    if (firstToken === 'diff') {
      if (tokens.length < 3) {
        throw new Error(`语法错误: 'diff' 需要变量名和表达式，例如: diff x sin(x)`);
      }
      if (!this._isValidIdentifier(tokens[1])) {
        throw new Error(`语法错误: 无效的变量名 '${tokens[1]}'`);
      }
      return;
    }
    
    if (['clear', 'cls', 'vars', 'hist', 'help'].includes(firstToken)) {
      if (tokens.length > 1) {
        throw new Error(`语法错误: '${firstToken}' 不需要参数`);
      }
      return;
    }
    
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      
      if (token === 'def') {
        if (i + 2 >= tokens.length) {
          throw new Error(`语法错误: 'def' 需要函数名、参数个数和函数体`);
        }
        const funcName = tokens[i + 1];
        if (!this._isValidIdentifier(funcName)) {
          throw new Error(`语法错误: 无效的函数名 '${funcName}'`);
        }
        const paramCount = parseInt(tokens[i + 2]);
        if (isNaN(paramCount) || paramCount < 0) {
          throw new Error(`语法错误: 参数个数必须是非负整数，得到 '${tokens[i + 2]}'`);
        }
        if (i + 2 + paramCount >= tokens.length) {
          throw new Error(`语法错误: 'def ${funcName} ${paramCount}' 需要 ${paramCount} 个参数名`);
        }
        for (let j = 0; j < paramCount; j++) {
          const paramName = tokens[i + 3 + j];
          if (!this._isValidIdentifier(paramName)) {
            throw new Error(`语法错误: 无效的参数名 '${paramName}'`);
          }
        }
        break;
      }
      
      if (token === '->') {
        if (i + 1 >= tokens.length) {
          throw new Error(`语法错误: '->' 需要变量名`);
        }
        const varName = tokens[++i];
        if (!this._isValidIdentifier(varName)) {
          throw new Error(`语法错误: 无效的变量名 '${varName}'`);
        }
        continue;
      }
      
      if (this.macros.hasOwnProperty(token)) continue;
      if (this.variables.hasOwnProperty(token)) continue;
      if (this.sciFunctions.hasOwnProperty(token)) continue;
      if (this.functions.hasOwnProperty(token)) continue;
      if (this.validOperators.includes(token)) continue;
      
      const num = parseFloat(token);
      if (!isNaN(num)) continue;
      
      if (this._isValidIdentifier(token)) {
        throw new Error(`错误: 未定义的标识符 '${token}'`);
      }
      
      throw new Error(`语法错误: 无效的标记 '${token}'`);
    }
  }

  _isValidIdentifier(name) {
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name);
  }

  _checkStackUnderflow(required, operationName) {
    if (this.stack.length < required) {
      throw new Error(`栈下溢: ${operationName} 需要 ${required} 个参数，当前栈只有 ${this.stack.length} 个元素`);
    }
  }

  evaluate(input) {
    const tokens = this.parse(input);
    if (tokens.length === 0) {
      return { operations: [], stack: [...this.stack] };
    }
    
    this._validateTokens(tokens);
    
    const firstToken = tokens[0];
    
    if (firstToken === 'record') {
      this.startRecording();
      return { 
        operations: [{ type: 'record', status: 'started' }], 
        stack: [...this.stack],
        special: { type: 'record', data: { status: 'recording' } }
      };
    }
    
    if (firstToken === 'stop') {
      const result = this.stopRecording();
      return { 
        operations: [{ type: 'stop', status: 'stopped', commandCount: result.commandCount }], 
        stack: [...this.stack],
        special: { type: 'stop', data: result }
      };
    }
    
    if (firstToken === 'play') {
      const macroName = tokens[1];
      let result;
      if (macroName) {
        result = this.playMacro(macroName);
      } else {
        result = this.playRecorded();
      }
      return {
        operations: result.operations,
        stack: result.stack,
        special: { type: 'play', data: result }
      };
    }
    
    if (firstToken === 'savemacro') {
      const name = tokens[1];
      const result = this.saveMacro(name);
      return {
        operations: [{ type: 'savemacro', name, commandCount: result.commandCount }],
        stack: [...this.stack],
        special: { type: 'savemacro', data: result }
      };
    }
    
    if (firstToken === 'macro') {
      const name = tokens[1];
      const result = this.playMacro(name);
      return {
        operations: result.operations,
        stack: result.stack,
        special: { type: 'macro', data: result }
      };
    }
    
    if (firstToken === 'listmacros') {
      const result = this.listMacros();
      return {
        operations: [{ type: 'listmacros', count: result.length }],
        stack: [...this.stack],
        special: { type: 'listmacros', data: result }
      };
    }
    
    if (firstToken === 'delmacro') {
      const name = tokens[1];
      const result = this.deleteMacro(name);
      return {
        operations: [{ type: 'delmacro', name }],
        stack: [...this.stack],
        special: { type: 'delmacro', data: result }
      };
    }
    
    if (firstToken === 'diff') {
      const variable = tokens[1];
      const expression = tokens.slice(2).join(' ');
      const result = this.differentiate(variable, expression);
      return {
        operations: [{ type: 'diff', variable, expression, result: result.derivative }],
        stack: [...this.stack],
        special: { type: 'diff', data: result }
      };
    }
    
    if (firstToken === 'clear') {
      this.clear();
      return {
        operations: [{ type: 'clear' }],
        stack: [],
        special: { type: 'clear', data: { cleared: true } }
      };
    }
    
    if (['cls', 'vars', 'hist', 'help'].includes(firstToken)) {
      return {
        operations: [{ type: firstToken }],
        stack: [...this.stack],
        special: { type: firstToken, data: {} }
      };
    }
    
    const operations = [];
    const savedStack = [...this.stack];
    let errorOccurred = false;
    
    try {
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        
        if (token === 'def') {
          const funcName = tokens[++i];
          const paramCount = parseInt(tokens[++i]);
          const bodyTokens = [];
          for (let j = 0; j < paramCount; j++) {
            bodyTokens.push(tokens[++i]);
          }
          const exprTokens = tokens.slice(++i);
          
          this._validateFunctionBody(exprTokens, bodyTokens);
          
          this.functions[funcName] = { paramCount, params: bodyTokens, body: exprTokens };
          operations.push({ type: 'def', name: funcName, params: bodyTokens, body: exprTokens });
          i = tokens.length - 1;
          continue;
        }
        
        if (token === '->') {
          const varName = tokens[++i];
          this._checkStackUnderflow(1, `存储变量 '${varName}'`);
          const value = this.stack[this.stack.length - 1];
          this.variables[varName] = value;
          operations.push({ type: 'store', variable: varName, value });
          continue;
        }
        
        if (this.variables.hasOwnProperty(token)) {
          const value = this.variables[token];
          this.stack.push(value);
          operations.push({ type: 'variable', name: token, value });
          continue;
        }
        
        if (this.sciFunctions.hasOwnProperty(token)) {
          const func = this.sciFunctions[token];
          const arity = func.length;
          if (arity === 0) {
            const result = func();
            this.stack.push(result);
            operations.push({ type: 'constant', name: token, result });
          } else {
            this._checkStackUnderflow(arity, `函数 '${token}'`);
            const args = [];
            for (let j = 0; j < arity; j++) {
              args.unshift(this.stack.pop());
            }
            const result = func.apply(null, args);
            this.stack.push(result);
            operations.push({ type: 'function', name: token, args, result });
          }
          continue;
        }
        
        if (this.macros.hasOwnProperty(token) && i === 0 && tokens.length === 1) {
          const result = this.playMacro(token);
          this.recordCommand(input);
          return {
            operations: result.operations,
            stack: [...this.stack],
            special: { type: 'macro', data: result }
          };
        }
        
        if (this.macros.hasOwnProperty(token)) {
          const result = this.playMacro(token);
          operations.push(...result.operations);
          operations.push({ type: 'macro', name: token, result: result.lastResult });
          continue;
        }
        
        if (this.functions.hasOwnProperty(token)) {
          const funcDef = this.functions[token];
          this._checkStackUnderflow(funcDef.paramCount, `自定义函数 '${token}'`);
          const args = [];
          for (let j = 0; j < funcDef.paramCount; j++) {
            args.unshift(this.stack.pop());
          }
          const savedVars = {};
          for (let j = 0; j < funcDef.paramCount; j++) {
            savedVars[funcDef.params[j]] = this.variables[funcDef.params[j]];
            this.variables[funcDef.params[j]] = args[j];
          }
          const funcSavedStack = [...this.stack];
          this.stack = [];
          
          let funcError = null;
          try {
            for (const bodyToken of funcDef.body) {
              if (this.variables.hasOwnProperty(bodyToken)) {
                this.stack.push(this.variables[bodyToken]);
              } else if (this.sciFunctions.hasOwnProperty(bodyToken)) {
                const func = this.sciFunctions[bodyToken];
                const arity = func.length;
                if (arity === 0) {
                  this.stack.push(func());
                } else {
                  this._checkStackUnderflow(arity, `函数体中的 '${bodyToken}'`);
                  const funcArgs = [];
                  for (let j = 0; j < arity; j++) {
                    funcArgs.unshift(this.stack.pop());
                  }
                  this.stack.push(func.apply(null, funcArgs));
                }
              } else if (this.validOperators.includes(bodyToken)) {
                this._checkStackUnderflow(2, `函数体中的运算符 '${bodyToken}'`);
                const b = this.stack.pop();
                const a = this.stack.pop();
                this.stack.push(this.applyOperator(bodyToken, a, b));
              } else if (!isNaN(parseFloat(bodyToken))) {
                this.stack.push(parseFloat(bodyToken));
              } else {
                throw new Error(`函数体执行错误: 未知标记 '${bodyToken}'`);
              }
            }
            
            if (this.stack.length === 0) {
              throw new Error(`函数 '${token}' 执行后栈为空，没有返回值`);
            }
          } catch (err) {
            funcError = err;
          }
          
          const result = funcError ? null : this.stack.pop();
          this.stack = funcSavedStack;
          
          for (const param of funcDef.params) {
            if (savedVars[param] !== undefined) {
              this.variables[param] = savedVars[param];
            } else {
              delete this.variables[param];
            }
          }
          
          if (funcError) {
            throw funcError;
          }
          
          this.stack.push(result);
          operations.push({ type: 'userfunc', name: token, args, result });
          continue;
        }
        
        if (this.validOperators.includes(token)) {
          this._checkStackUnderflow(2, `运算符 '${token}'`);
          const b = this.stack.pop();
          const a = this.stack.pop();
          const result = this.applyOperator(token, a, b);
          this.stack.push(result);
          operations.push({ type: 'operator', op: token, a, b, result });
          continue;
        }
        
        const num = parseFloat(token);
        if (!isNaN(num)) {
          this.stack.push(num);
          operations.push({ type: 'number', value: num });
          continue;
        }
        
        throw new Error(`未知标记: '${token}'`);
      }
    } catch (err) {
      errorOccurred = true;
      this.stack = savedStack;
      throw err;
    }
    
    this.recordCommand(input);
    
    return { operations, stack: [...this.stack] };
  }

  _validateFunctionBody(bodyTokens, paramNames) {
    const localVars = new Set(paramNames);
    for (const token of bodyTokens) {
      if (localVars.has(token)) continue;
      if (this.sciFunctions.hasOwnProperty(token)) continue;
      if (this.validOperators.includes(token)) continue;
      if (!isNaN(parseFloat(token))) continue;
      if (this.variables.hasOwnProperty(token)) continue;
      if (this.functions.hasOwnProperty(token)) continue;
      throw new Error(`函数体包含无效标记 '${token}'`);
    }
  }

  isOperator(token) {
    return this.validOperators.includes(token);
  }

  applyOperator(op, a, b) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': 
        if (b === 0) throw new Error('算术错误: 除数不能为零');
        return a / b;
      case '^': return Math.pow(a, b);
      case '%': 
        if (b === 0) throw new Error('算术错误: 模运算除数不能为零');
        return a % b;
      default: throw new Error(`未知运算符: '${op}'`);
    }
  }

  clear() {
    this.stack = [];
  }

  getStack() {
    return [...this.stack];
  }

  getVariables() {
    return { ...this.variables };
  }

  getFunctions() {
    return { ...this.functions };
  }

  getMacros() {
    return { ...this.macros };
  }

  startRecording() {
    if (this.isRecording) {
      throw new Error('已经在录制中');
    }
    this.isRecording = true;
    this.recordedCommands = [];
    return { status: 'recording' };
  }

  stopRecording() {
    if (!this.isRecording) {
      throw new Error('当前没有正在录制的宏');
    }
    this.isRecording = false;
    const commands = [...this.recordedCommands];
    return { status: 'stopped', commandCount: commands.length, commands };
  }

  saveMacro(name) {
    if (!this._isValidIdentifier(name)) {
      throw new Error(`无效的宏名 '${name}'`);
    }
    if (this.recordedCommands.length === 0) {
      throw new Error('没有录制的命令可保存');
    }
    this.macros[name] = [...this.recordedCommands];
    return { name, commandCount: this.recordedCommands.length };
  }

  playMacro(name) {
    if (!this.macros.hasOwnProperty(name)) {
      throw new Error(`宏 '${name}' 不存在`);
    }
    const macro = this.macros[name];
    const allOperations = [];
    let lastResult = null;
    
    for (const cmd of macro) {
      const result = this.evaluate(cmd);
      allOperations.push(...result.operations);
      if (result.stack.length > 0) {
        lastResult = result.stack[result.stack.length - 1];
      }
    }
    
    return { operations: allOperations, stack: [...this.stack], lastResult, macroName: name };
  }

  playRecorded() {
    if (this.recordedCommands.length === 0) {
      throw new Error('没有录制的命令可播放');
    }
    const allOperations = [];
    for (const cmd of this.recordedCommands) {
      const result = this.evaluate(cmd);
      allOperations.push(...result.operations);
    }
    return { operations: allOperations, stack: [...this.stack] };
  }

  deleteMacro(name) {
    if (!this.macros.hasOwnProperty(name)) {
      throw new Error(`宏 '${name}' 不存在`);
    }
    delete this.macros[name];
    return { name, deleted: true };
  }

  listMacros() {
    const macroList = [];
    for (const [name, commands] of Object.entries(this.macros)) {
      macroList.push({
        name,
        commandCount: commands.length,
        commands: [...commands]
      });
    }
    return macroList;
  }

  recordCommand(command) {
    if (this.isRecording && command && !this.specialCommands.includes(command.split(/\s+/)[0])) {
      this.recordedCommands.push(command);
    }
  }

  differentiate(variable, expression) {
    try {
      const expr = math.parse(expression);
      const derivative = math.derivative(expr, variable);
      return {
        variable,
        original: expression,
        derivative: derivative.toString(),
        derivativeLatex: derivative.toTex()
      };
    } catch (err) {
      throw new Error(`求导失败: ${err.message}`);
    }
  }

  getTopElement() {
    if (this.stack.length === 0) return null;
    return this.stack[this.stack.length - 1];
  }

  getStackContext() {
    const top = this.getTopElement();
    const stackSize = this.stack.length;
    
    let type = 'empty';
    if (top !== null) {
      if (typeof top === 'number') {
        if (Math.abs(top) >= 1000000) {
          type = 'large_number';
        } else if (top >= 0 && top <= 1) {
          type = 'probability';
        } else if (Number.isInteger(top)) {
          type = 'integer';
        } else {
          type = 'float';
        }
      } else if (Array.isArray(top)) {
        type = 'vector';
      } else if (typeof top === 'object' && top !== null) {
        type = 'matrix';
      }
    }
    
    return {
      topElement: top,
      stackSize,
      type,
      hasAtLeast: (n) => stackSize >= n
    };
  }
}

module.exports = RPNCalculator;

const math = require('mathjs');

class RPNCalculator {
  constructor() {
    this.stack = [];
    this.variables = {};
    this.functions = {};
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
  }

  parse(input) {
    const tokens = input.trim().split(/\s+/).filter(t => t.length > 0);
    return tokens;
  }

  _validateTokens(tokens) {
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
}

module.exports = RPNCalculator;

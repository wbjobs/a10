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
  }

  parse(input) {
    const tokens = input.trim().split(/\s+/);
    return tokens;
  }

  evaluate(input) {
    const tokens = this.parse(input);
    const operations = [];
    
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
        this.functions[funcName] = { paramCount, params: bodyTokens, body: exprTokens };
        operations.push({ type: 'def', name: funcName, params: bodyTokens, body: exprTokens });
        i = tokens.length - 1;
        continue;
      }
      
      if (token === '->') {
        const varName = tokens[++i];
        if (this.stack.length === 0) {
          throw new Error('栈为空，无法存储变量');
        }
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
          if (this.stack.length < arity) {
            throw new Error(`栈元素不足，${token}需要${arity}个参数`);
          }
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
        if (this.stack.length < funcDef.paramCount) {
          throw new Error(`栈元素不足，${token}需要${funcDef.paramCount}个参数`);
        }
        const args = [];
        for (let j = 0; j < funcDef.paramCount; j++) {
          args.unshift(this.stack.pop());
        }
        const savedVars = {};
        for (let j = 0; j < funcDef.paramCount; j++) {
          savedVars[funcDef.params[j]] = this.variables[funcDef.params[j]];
          this.variables[funcDef.params[j]] = args[j];
        }
        const savedStack = [...this.stack];
        this.stack = [];
        for (const bodyToken of funcDef.body) {
          if (this.variables.hasOwnProperty(bodyToken)) {
            this.stack.push(this.variables[bodyToken]);
          } else if (this.sciFunctions.hasOwnProperty(bodyToken)) {
            const func = this.sciFunctions[bodyToken];
            const arity = func.length;
            if (arity === 0) {
              this.stack.push(func());
            } else {
              if (this.stack.length < arity) {
                throw new Error(`函数体执行失败，${bodyToken}需要${arity}个参数`);
              }
              const args = [];
              for (let j = 0; j < arity; j++) {
                args.unshift(this.stack.pop());
              }
              this.stack.push(func.apply(null, args));
            }
          } else if (this.isOperator(bodyToken)) {
            if (this.stack.length < 2) {
              throw new Error(`函数体执行失败，${bodyToken}需要2个参数`);
            }
            const b = this.stack.pop();
            const a = this.stack.pop();
            this.stack.push(this.applyOperator(bodyToken, a, b));
          } else if (!isNaN(parseFloat(bodyToken))) {
            this.stack.push(parseFloat(bodyToken));
          } else {
            throw new Error(`未知标记: ${bodyToken}`);
          }
        }
        const result = this.stack.pop();
        this.stack = savedStack;
        this.stack.push(result);
        for (const param of funcDef.params) {
          if (savedVars[param] !== undefined) {
            this.variables[param] = savedVars[param];
          } else {
            delete this.variables[param];
          }
        }
        operations.push({ type: 'userfunc', name: token, args, result });
        continue;
      }
      
      if (this.isOperator(token)) {
        if (this.stack.length < 2) {
          throw new Error(`栈元素不足，${token}需要2个参数`);
        }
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
      
      throw new Error(`未知标记: ${token}`);
    }
    
    return { operations, stack: [...this.stack] };
  }

  isOperator(token) {
    return ['+', '-', '*', '/', '^', '%'].includes(token);
  }

  applyOperator(op, a, b) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': 
        if (b === 0) throw new Error('除数不能为零');
        return a / b;
      case '^': return Math.pow(a, b);
      case '%': return a % b;
      default: throw new Error(`未知运算符: ${op}`);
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

class AutoComplete {
  constructor(calculator) {
    this.calc = calculator;
    this.allKeywords = [];
    this.refreshKeywords();
  }

  refreshKeywords() {
    this.allKeywords = [
      ...Object.keys(this.calc.sciFunctions),
      ...this.calc.validOperators,
      ...Object.keys(this.calc.variables),
      ...Object.keys(this.calc.functions),
      ...Object.keys(this.calc.macros),
      ...this.calc.specialCommands,
      'pi', 'e', 'clear', 'cls', 'vars', 'hist', 'help'
    ];
  }

  getCompletions(prefix, cursorPosition = null) {
    this.refreshKeywords();
    
    if (!prefix || prefix.length === 0) {
      return this.getContextualSuggestions();
    }
    
    const tokens = prefix.trim().split(/\s+/);
    const lastToken = tokens[tokens.length - 1];
    const previousTokens = tokens.slice(0, -1);
    
    if (lastToken.length === 0) {
      return this.getContextualSuggestions();
    }
    
    const matches = this.allKeywords.filter(kw => 
      kw.toLowerCase().startsWith(lastToken.toLowerCase())
    );
    
    const completions = matches.map(kw => ({
      keyword: kw,
      type: this._getKeywordType(kw),
      description: this._getKeywordDescription(kw),
      match: lastToken
    }));
    
    if (previousTokens.length > 0) {
      const contextual = this.getContextualSuggestions(previousTokens);
      const contextualMatches = contextual.filter(s => 
        s.keyword.toLowerCase().startsWith(lastToken.toLowerCase())
      );
      completions.push(...contextualMatches.filter(c => 
        !completions.find(ec => ec.keyword === c.keyword)
      ));
    }
    
    return completions.sort((a, b) => {
      const aExact = a.keyword.toLowerCase() === lastToken.toLowerCase();
      const bExact = b.keyword.toLowerCase() === lastToken.toLowerCase();
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;
      return a.keyword.localeCompare(b.keyword);
    });
  }

  getContextualSuggestions(previousTokens = []) {
    const suggestions = [];
    const ctx = this.calc.getStackContext();
    
    if (ctx.stackSize >= 2) {
      suggestions.push({
        keyword: '+',
        type: 'operator',
        description: '加法 (a b +)',
        priority: 10
      });
      suggestions.push({
        keyword: '-',
        type: 'operator',
        description: '减法 (a b -)',
        priority: 9
      });
      suggestions.push({
        keyword: '*',
        type: 'operator',
        description: '乘法 (a b *)',
        priority: 8
      });
      suggestions.push({
        keyword: '/',
        type: 'operator',
        description: '除法 (a b /)',
        priority: 7
      });
      suggestions.push({
        keyword: '^',
        type: 'operator',
        description: '幂运算 (a b ^)',
        priority: 6
      });
      suggestions.push({
        keyword: '%',
        type: 'operator',
        description: '模运算 (a b %)',
        priority: 5
      });
    }
    
    if (ctx.stackSize >= 1) {
      suggestions.push({
        keyword: '->',
        type: 'store',
        description: '存储变量 (值 -> 变量名)',
        priority: 8
      });
      
      for (const [name, func] of Object.entries(this.calc.sciFunctions)) {
        if (func.length === 1) {
          suggestions.push({
            keyword: name,
            type: 'function',
            description: `科学函数 (值 ${name})`,
            priority: 4
          });
        }
      }
      
      suggestions.push({
        keyword: 'sqrt',
        type: 'function',
        description: '平方根 (值 sqrt)',
        priority: 7
      });
      
      suggestions.push({
        keyword: 'sin',
        type: 'function',
        description: '正弦函数 (值 sin)',
        priority: 6
      });
      
      suggestions.push({
        keyword: 'cos',
        type: 'function',
        description: '余弦函数 (值 cos)',
        priority: 6
      });
    }
    
    if (ctx.stackSize === 0) {
      suggestions.push({
        keyword: 'pi',
        type: 'constant',
        description: '常量 π',
        priority: 5
      });
      suggestions.push({
        keyword: 'e',
        type: 'constant',
        description: '常量 e',
        priority: 5
      });
    }
    
    if (ctx.type === 'integer' && ctx.stackSize >= 1) {
      suggestions.push({
        keyword: 'fact',
        type: 'function',
        description: '阶乘 (整数 fact)',
        priority: 7
      });
      suggestions.push({
        keyword: 'fib',
        type: 'function',
        description: '斐波那契 (n fib)',
        priority: 5
      });
    }
    
    if (ctx.type === 'probability' && ctx.stackSize >= 1) {
      suggestions.push({
        keyword: 'asin',
        type: 'function',
        description: '反正弦 (值 asin)',
        priority: 8
      });
      suggestions.push({
        keyword: 'acos',
        type: 'function',
        description: '反余弦 (值 acos)',
        priority: 8
      });
    }
    
    if (ctx.type === 'large_number' && ctx.stackSize >= 1) {
      suggestions.push({
        keyword: 'log',
        type: 'function',
        description: '常用对数 (值 log)',
        priority: 7
      });
      suggestions.push({
        keyword: 'ln',
        type: 'function',
        description: '自然对数 (值 ln)',
        priority: 6
      });
    }
    
    if (ctx.type === 'vector' && ctx.stackSize >= 2) {
      suggestions.push({
        keyword: 'dot',
        type: 'vector_op',
        description: '向量点积 (v1 v2 dot)',
        priority: 10
      });
      suggestions.push({
        keyword: 'cross',
        type: 'vector_op',
        description: '向量叉积 (v1 v2 cross)',
        priority: 9
      });
      suggestions.push({
        keyword: 'vadd',
        type: 'vector_op',
        description: '向量加法 (v1 v2 vadd)',
        priority: 8
      });
      suggestions.push({
        keyword: 'vsub',
        type: 'vector_op',
        description: '向量减法 (v1 v2 vsub)',
        priority: 8
      });
    }
    
    if (ctx.type === 'matrix' && ctx.stackSize >= 2) {
      suggestions.push({
        keyword: 'mmul',
        type: 'matrix_op',
        description: '矩阵乘法 (m1 m2 mmul)',
        priority: 10
      });
      suggestions.push({
        keyword: 'madd',
        type: 'matrix_op',
        description: '矩阵加法 (m1 m2 madd)',
        priority: 9
      });
      suggestions.push({
        keyword: 'det',
        type: 'matrix_op',
        description: '矩阵行列式 (m det)',
        priority: 8
      });
      suggestions.push({
        keyword: 'inv',
        type: 'matrix_op',
        description: '矩阵逆 (m inv)',
        priority: 7
      });
    }
    
    for (const [name, func] of Object.entries(this.calc.functions)) {
      if (ctx.stackSize >= func.paramCount) {
        suggestions.push({
          keyword: name,
          type: 'userfunc',
          description: `自定义函数 (${func.paramCount}参数)`,
          priority: 6
        });
      }
    }
    
    for (const name of Object.keys(this.calc.macros)) {
      suggestions.push({
        keyword: name,
        type: 'macro',
        description: '宏',
        priority: 5
      });
    }
    
    for (const name of Object.keys(this.calc.variables)) {
      suggestions.push({
        keyword: name,
        type: 'variable',
        description: `变量 = ${this._formatNumber(this.calc.variables[name])}`,
        priority: 5
      });
    }
    
    suggestions.push({
      keyword: 'record',
      type: 'command',
      description: '开始录制宏',
      priority: 3
    });
    suggestions.push({
      keyword: 'stop',
      type: 'command',
      description: '停止录制宏',
      priority: 3
    });
    suggestions.push({
      keyword: 'listmacros',
      type: 'command',
      description: '列出所有宏',
      priority: 3
    });
    suggestions.push({
      keyword: 'diff',
      type: 'command',
      description: '求导 (diff 变量 表达式)',
      priority: 4
    });
    
    if (previousTokens.length > 0 && previousTokens[previousTokens.length - 1] === 'diff') {
      return [{
        keyword: 'x',
        type: 'variable',
        description: '求导变量',
        priority: 10
      }, {
        keyword: 'sin(x)',
        type: 'expression',
        description: '示例表达式',
        priority: 9
      }, {
        keyword: 'x^2',
        type: 'expression',
        description: '示例表达式',
        priority: 8
      }];
    }
    
    if (previousTokens.length > 0 && previousTokens[previousTokens.length - 1] === '->') {
      return [{
        keyword: 'x',
        type: 'variable',
        description: '变量名',
        priority: 10
      }, {
        keyword: 'y',
        type: 'variable',
        description: '变量名',
        priority: 9
      }, {
        keyword: 'result',
        type: 'variable',
        description: '变量名',
        priority: 8
      }];
    }
    
    return suggestions.sort((a, b) => (b.priority || 0) - (a.priority || 0));
  }

  _getKeywordType(kw) {
    if (this.calc.validOperators.includes(kw)) return 'operator';
    if (this.calc.sciFunctions.hasOwnProperty(kw)) return 'function';
    if (this.calc.variables.hasOwnProperty(kw)) return 'variable';
    if (this.calc.functions.hasOwnProperty(kw)) return 'userfunc';
    if (this.calc.macros.hasOwnProperty(kw)) return 'macro';
    if (kw === 'pi' || kw === 'e') return 'constant';
    if (kw === '->') return 'store';
    if (this.calc.specialCommands.includes(kw)) return 'command';
    return 'other';
  }

  _getKeywordDescription(kw) {
    const type = this._getKeywordType(kw);
    switch (type) {
      case 'operator': return `运算符 (a b ${kw})`;
      case 'function': return `科学函数 (值 ${kw})`;
      case 'variable': return `变量 = ${this._formatNumber(this.calc.variables[kw])}`;
      case 'userfunc': return `自定义函数 (${this.calc.functions[kw].paramCount}参数)`;
      case 'macro': return `宏 (${this.calc.macros[kw].length}命令)`;
      case 'constant': return `常量 ${kw}`;
      case 'store': return '存储变量';
      case 'command': return '特殊命令';
      default: return '';
    }
  }

  _formatNumber(num) {
    if (typeof num !== 'number') return String(num);
    if (Number.isInteger(num)) return num.toString();
    return num.toFixed(4).replace(/\.?0+$/, '');
  }

  applyCompletion(input, completion, cursorPos) {
    const tokens = input.trim().split(/\s+/);
    if (tokens.length === 0) {
      return completion.keyword + ' ';
    }
    
    const lastToken = tokens[tokens.length - 1];
    const prefix = input.substring(0, input.length - lastToken.length);
    
    return prefix + completion.keyword + ' ';
  }
}

module.exports = AutoComplete;

class ASTDrawer {
  constructor() {
    this.operators = ['+', '-', '*', '/', '^', '%'];
  }

  buildAST(operations) {
    if (!operations || operations.length === 0) {
      return null;
    }

    const stack = [];
    
    for (const op of operations) {
      if (op.type === 'number') {
        stack.push({
          type: 'number',
          value: op.value,
          label: String(op.value),
          children: []
        });
      } else if (op.type === 'variable') {
        stack.push({
          type: 'variable',
          name: op.name,
          value: op.value,
          label: `${op.name}=${op.value}`,
          children: []
        });
      } else if (op.type === 'constant') {
        stack.push({
          type: 'constant',
          name: op.name,
          value: op.result,
          label: `${op.name}`,
          children: []
        });
      } else if (op.type === 'operator') {
        const right = stack.pop();
        const left = stack.pop();
        stack.push({
          type: 'operator',
          op: op.op,
          value: op.result,
          label: op.op,
          children: [left, right]
        });
      } else if (op.type === 'function') {
        const children = op.args.map(arg => ({
          type: 'number',
          value: arg,
          label: String(arg),
          children: []
        }));
        stack.push({
          type: 'function',
          name: op.name,
          value: op.result,
          label: op.name,
          children
        });
      } else if (op.type === 'userfunc') {
        const children = op.args.map(arg => ({
          type: 'number',
          value: arg,
          label: String(arg),
          children: []
        }));
        stack.push({
          type: 'userfunc',
          name: op.name,
          value: op.result,
          label: op.name,
          children
        });
      } else if (op.type === 'store') {
        stack.push({
          type: 'store',
          variable: op.variable,
          value: op.value,
          label: `-> ${op.variable}`,
          children: [{
            type: 'number',
            value: op.value,
            label: String(op.value),
            children: []
          }]
        });
      }
    }

    return stack[stack.length - 1] || null;
  }

  getTreeHeight(node) {
    if (!node || !node.children || node.children.length === 0) return 1;
    return 1 + Math.max(...node.children.map(c => this.getTreeHeight(c)));
  }

  getMaxLabelLength(node, maxLen = 0) {
    if (!node) return maxLen;
    maxLen = Math.max(maxLen, node.label.length);
    if (node.children) {
      for (const child of node.children) {
        maxLen = this.getMaxLabelLength(child, maxLen);
      }
    }
    return maxLen;
  }

  draw(operations, width = 80, height = 24) {
    const ast = this.buildAST(operations);
    if (!ast) {
      return ['(空表达式)'];
    }

    const treeHeight = this.getTreeHeight(ast);
    const maxLabelLen = this.getMaxLabelLength(ast);
    const cellWidth = Math.max(maxLabelLen + 2, 4);
    
    const lines = [];
    this._drawNode(ast, 0, width, 0, lines, cellWidth);
    
    return lines.slice(0, height);
  }

  _drawNode(node, left, right, depth, lines, cellWidth) {
    if (!node) return;
    
    if (!lines[depth * 2]) {
      lines[depth * 2] = '';
    }
    if (!lines[depth * 2 + 1]) {
      lines[depth * 2 + 1] = '';
    }
    
    const center = Math.floor((left + right) / 2);
    const label = node.label;
    const paddedLabel = this._padCenter(label, cellWidth);
    const labelStart = center - Math.floor(cellWidth / 2);
    
    while (lines[depth * 2].length < labelStart) {
      lines[depth * 2] += ' ';
    }
    lines[depth * 2] = lines[depth * 2].substring(0, labelStart) + paddedLabel + lines[depth * 2].substring(labelStart + cellWidth);
    
    if (node.children && node.children.length > 0) {
      const childCount = node.children.length;
      const segmentWidth = Math.floor((right - left) / childCount);
      
      for (let i = 0; i < childCount; i++) {
        const childLeft = left + i * segmentWidth;
        const childRight = left + (i + 1) * segmentWidth;
        const childCenter = Math.floor((childLeft + childRight) / 2);
        
        const connectorLine = depth * 2 + 1;
        if (!lines[connectorLine]) {
          lines[connectorLine] = '';
        }
        
        const startCol = Math.min(center, childCenter);
        const endCol = Math.max(center, childCenter);
        
        while (lines[connectorLine].length <= endCol) {
          lines[connectorLine] += ' ';
        }
        
        if (childCount > 1) {
          if (i === 0) {
            lines[connectorLine] = this._setCharAt(lines[connectorLine], center, '┬');
          }
          lines[connectorLine] = this._setCharAt(lines[connectorLine], childCenter, '┴');
          
          for (let col = startCol + 1; col < endCol; col++) {
            lines[connectorLine] = this._setCharAt(lines[connectorLine], col, '─');
          }
          
          if (childCenter < center) {
            lines[connectorLine] = this._setCharAt(lines[connectorLine], childCenter, '┌');
          } else if (childCenter > center) {
            lines[connectorLine] = this._setCharAt(lines[connectorLine], childCenter, '┐');
          }
        } else {
          lines[connectorLine] = this._setCharAt(lines[connectorLine], center, '│');
        }
        
        this._drawNode(node.children[i], childLeft, childRight, depth + 1, lines, cellWidth);
      }
    }
  }

  _padCenter(str, width) {
    const len = str.length;
    if (len >= width) return str.substring(0, width);
    const left = Math.floor((width - len) / 2);
    const right = width - len - left;
    return ' '.repeat(left) + str + ' '.repeat(right);
  }

  _setCharAt(str, index, char) {
    if (index < 0 || index >= str.length) {
      while (str.length <= index) {
        str += ' ';
      }
    }
    return str.substring(0, index) + char + str.substring(index + 1);
  }

  drawCompact(operations) {
    const ast = this.buildAST(operations);
    if (!ast) return ['(空)'];
    
    const lines = [];
    this._drawCompact(ast, 0, '', true, lines);
    return lines;
  }

  _drawCompact(node, depth, prefix, isLast, lines) {
    if (!node) return;
    
    const connector = isLast ? '└── ' : '├── ';
    const valueStr = node.value !== undefined ? ` = ${this._formatNumber(node.value)}` : '';
    lines.push(prefix + connector + node.label + valueStr);
    
    if (node.children && node.children.length > 0) {
      const newPrefix = prefix + (isLast ? '    ' : '│   ');
      for (let i = 0; i < node.children.length; i++) {
        this._drawCompact(node.children[i], depth + 1, newPrefix, i === node.children.length - 1, lines);
      }
    }
  }

  _formatNumber(num) {
    if (typeof num !== 'number') return String(num);
    if (Number.isInteger(num)) return num.toString();
    return num.toFixed(6).replace(/\.?0+$/, '');
  }
}

module.exports = ASTDrawer;

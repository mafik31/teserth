class MoonsecDeobfuscator {
    deobfuscate(code) {
        console.log('  [*] Applying Moonsec patterns...');
        
        // Multi-pass deobfuscation
        let previousCode = '';
        let iterations = 0;
        const maxIterations = 5;
        
        while (code !== previousCode && iterations < maxIterations) {
            previousCode = code;
            
            // 1. VM wrapper removal
            code = this.removeVMWrapper(code);
            
            // 2. String decryption (multiple methods)
            code = this.decryptStrings(code);
            
            // 3. XOR encryption
            code = this.decryptXOR(code);
            
            // 4. Bit operations
            code = this.decodeBitOperations(code);
            
            // 5. Constant decryption
            code = this.decryptConstants(code);
            
            // 6. Control flow deobfuscation
            code = this.deobfuscateControlFlow(code);
            
            // 7. Stack-based VM
            code = this.deobfuscateStackVM(code);
            
            // 8. Instruction table decoding
            code = this.decodeInstructionTable(code);
            
            // 9. Environment wrapper
            code = this.cleanEnvironment(code);
            
            // 10. Opcode handling
            code = this.handleOpcodes(code);
            
            iterations++;
            console.log(`    - Pass ${iterations} complete`);
        }
        
        console.log(`  [✓] Moonsec deobfuscation complete (${iterations} passes)`);
        return code;
    }

    removeVMWrapper(code) {
        // Moonsec VM wrapper patterns:
        // local function VM() ... end
        // VM()
        
        // Pattern 1: Find VM function declarations
        const vmPattern = /local\s+function\s+(\w+)\s*\(\s*\)[\s\S]*?end/g;
        let match;
        
        while ((match = vmPattern.exec(code)) !== null) {
            const funcName = match[1];
            const funcBody = match[0];
            
            // Check if this looks like a Moonsec VM
            if (funcBody.includes('Instructions') || 
                funcBody.includes('Constants') || 
                funcBody.includes('Protos')) {
                
                console.log(`    - Found VM function: ${funcName}`);
                
                // Try to extract the actual code
                const extracted = this.extractVMCode(funcBody);
                if (extracted && extracted !== funcBody) {
                    code = code.replace(funcBody, extracted);
                    console.log('    - VM code extracted!');
                }
            }
        }
        
        // Pattern 2: Remove VM invocations
        code = code.replace(/(\w+)\s*\(\s*\)\s*;?\s*$/gm, '-- [VM invocation removed]');
        
        return code;
    }

    extractVMCode(vmBody) {
        // Try to find and extract Instructions and Constants
        const instrMatch = vmBody.match(/local\s+(\w+)\s*=\s*\{([^}]*)\}/);
        const constMatch = vmBody.match(/local\s+(\w+)\s*=\s*\{([^}]*)\}/g);
        
        if (instrMatch) {
            console.log('    - Found instruction table');
            
            // Parse instructions
            const instructions = instrMatch[2].split(',').map(i => i.trim());
            
            // Look for string constants
            const strings = [];
            if (constMatch) {
                for (const cm of constMatch) {
                    const stringMatches = cm.match(/['"]([^'"]+)['"]/g);
                    if (stringMatches) {
                        strings.push(...stringMatches.map(s => s.slice(1, -1)));
                    }
                }
            }
            
            // Try to reconstruct code from VM
            if (instructions.length > 0) {
                return this.reconstructFromVM(instructions, strings);
            }
        }
        
        return vmBody;
    }

    reconstructFromVM(instructions, constants) {
        // This is a simplified VM reconstruction
        // Real Moonsec VMs are much more complex
        
        let output = [];
        let stack = [];
        
        for (let i = 0; i < Math.min(instructions.length, 1000); i++) {
            const instr = instructions[i];
            
            // Try to identify instruction types
            if (instr.match(/^[0-9]+$/)) {
                const opcode = parseInt(instr);
                
                // Common Lua opcodes (simplified)
                if (opcode === 0) { // LOADK
                    if (constants[i]) {
                        stack.push(constants[i]);
                    }
                } else if (opcode === 1) { // LOADNIL
                    stack.push('nil');
                } else if (opcode >= 10 && opcode <= 20) { // Arithmetic
                    if (stack.length >= 2) {
                        const b = stack.pop();
                        const a = stack.pop();
                        stack.push(`(${a} + ${b})`);
                    }
                }
            }
        }
        
        if (output.length > 0) {
            return output.join('\n');
        }
        
        // If reconstruction failed, return comments about what we found
        return `-- [VM detected: ${instructions.length} instructions, ${constants.length} constants]`;
    }

    decryptStrings(code) {
        console.log('    - Decrypting Moonsec strings...');
        
        // Pattern 1: "\99\111\100\101" -> "code"
        code = code.replace(/["']((?:\\[0-9]{1,3})+)['"]/g, (match, escaped) => {
            const codes = escaped.match(/\\([0-9]{1,3})/g);
            if (codes) {
                const str = codes.map(c => String.fromCharCode(parseInt(c.substring(1)))).join('');
                return `"${str.replace(/"/g, '\\"')}"`;
            }
            return match;
        });
        
        // Pattern 2: Char array to string
        code = code.replace(/\{((?:\d+,?\s*){4,})\}/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
            if (numArray.every(n => n >= 0 && n <= 255)) {
                const printableCount = numArray.filter(n => n >= 32 && n <= 126).length;
                if (printableCount / numArray.length > 0.5) {
                    const str = numArray.map(n => String.fromCharCode(n)).join('');
                    return `"${str.replace(/"/g, '\\"')}"`;
                }
            }
            return match;
        });
        
        // Pattern 3: string.char sequences
        code = code.replace(/string\.char\s*\(\s*([\d,\s]+)\s*\)/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
            if (numArray.length > 0) {
                const str = numArray.map(n => String.fromCharCode(n)).join('');
                return `"${str.replace(/"/g, '\\"')}"`;
            }
            return match;
        });
        
        return code;
    }

    decryptXOR(code) {
        console.log('    - Decrypting XOR operations...');
        
        // bit.bxor(a, b) -> a ^ b (and calculate if both are numbers)
        code = code.replace(/bit\.bxor\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) ^ parseInt(b));
        });
        
        // bit32.bxor (Lua 5.2+)
        code = code.replace(/bit32\.bxor\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) ^ parseInt(b));
        });
        
        // Multi-argument XOR
        code = code.replace(/bit\.bxor\s*\(\s*(\d+(?:\s*,\s*\d+)+)\s*\)/g, (match, nums) => {
            const numArray = nums.split(',').map(n => parseInt(n.trim()));
            let result = numArray[0];
            for (let i = 1; i < numArray.length; i++) {
                result ^= numArray[i];
            }
            return String(result);
        });
        
        return code;
    }

    decodeBitOperations(code) {
        // bit.band (AND)
        code = code.replace(/bit\.band\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) & parseInt(b));
        });
        
        // bit.bor (OR)
        code = code.replace(/bit\.bor\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) | parseInt(b));
        });
        
        // bit.lshift (Left shift)
        code = code.replace(/bit\.lshift\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) << parseInt(b));
        });
        
        // bit.rshift (Right shift)
        code = code.replace(/bit\.rshift\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)/g, (match, a, b) => {
            return String(parseInt(a) >> parseInt(b));
        });
        
        return code;
    }

    decryptConstants(code) {
        console.log('    - Decrypting constants...');
        
        // Pattern 1: (function() return 123 end)()
        code = code.replace(/\(function\s*\(\s*\)\s*return\s+(\d+)\s+end\)\s*\(\s*\)/g, '$1');
        
        // Pattern 2: (function() return "string" end)()
        code = code.replace(/\(function\s*\(\s*\)\s*return\s+(['"])([^'"]+)\1\s+end\)\s*\(\s*\)/g, '$1$2$1');
        
        // Pattern 3: (function() return true end)()
        code = code.replace(/\(function\s*\(\s*\)\s*return\s+(true|false|nil)\s+end\)\s*\(\s*\)/g, '$1');
        
        // Pattern 4: Wrapped expressions
        code = code.replace(/\(function\s*\(\s*\)\s*return\s+(.+?)\s+end\)\s*\(\s*\)/g, '($1)');
        
        return code;
    }

    deobfuscateControlFlow(code) {
        console.log('    - Deobfuscating control flow...');
        
        // State machine pattern
        code = code.replace(/while\s+true\s+do\s+if\s+(\w+)\s*==\s*\d+/g, (match, stateVar) => {
            return `-- [Control flow flattened]\ndo`;
        });
        
        // Remove state variable assignments
        code = code.replace(/(\w+)\s*=\s*\d+\s*;?\s*$/gm, '');
        
        // Simplify jump tables
        code = code.replace(/elseif\s+(\w+)\s*==\s*\d+\s+then/g, 'else');
        
        // Remove redundant breaks
        code = code.replace(/break\s*;\s*$/gm, '');
        
        return code;
    }

    deobfuscateStackVM(code) {
        console.log('    - Deobfuscating stack VM...');
        
        // Pattern: Stack[Top] = value
        code = code.replace(/(\w+)\[(\w+)\]\s*=\s*([^;\n]+)/g, (match, stack, top, value) => {
            if (stack.toLowerCase().includes('stack') || stack.toLowerCase() === 'stk') {
                return `local stackValue = ${value}`;
            }
            return match;
        });
        
        // Pattern: local A = Stack[Top]
        code = code.replace(/local\s+(\w+)\s*=\s*(\w+)\[(\w+)\]/g, (match, var1, stack, top) => {
            if (stack.toLowerCase().includes('stack') || stack.toLowerCase() === 'stk') {
                return `local ${var1} = stackValue`;
            }
            return match;
        });
        
        // Pattern: Stack[Top - 1]
        code = code.replace(/(\w+)\[(\w+)\s*-\s*\d+\]/g, (match, stack, top) => {
            if (stack.toLowerCase().includes('stack')) {
                return 'stackValue';
            }
            return match;
        });
        
        return code;
    }

    decodeInstructionTable(code) {
        // Moonsec instruction table pattern
        // local Instructions = {1, 2, 3, ...}
        
        const instrPattern = /local\s+Instructions\s*=\s*\{([^}]{20,})\}/;
        const match = code.match(instrPattern);
        
        if (match) {
            console.log('    - Found instruction table');
            const instructions = match[1].split(',').map(i => i.trim());
            console.log(`    - ${instructions.length} instructions found`);
            
            // Mark the instruction table
            code = code.replace(instrPattern, `-- [Instruction table: ${instructions.length} opcodes]`);
        }
        
        return code;
    }

    cleanEnvironment(code) {
        console.log('    - Cleaning environment wrappers...');
        
        // getfenv/setfenv obfuscation
        code = code.replace(/getfenv\s*\(\s*\)\s*\[([^\]]+)\]/g, '_G[$1]');
        code = code.replace(/getfenv\s*\(\s*(\d+)\s*\)/g, '_ENV');
        code = code.replace(/setfenv\s*\([^)]+\)/g, '-- [setfenv removed]');
        
        // Environment table access
        code = code.replace(/(\w+Env)\s*\[(['"])([^'"]+)\2\]/g, (match, env, q, name) => {
            if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
                return name;
            }
            return match;
        });
        
        // loadstring wrappers
        code = code.replace(/loadstring\s*\(\s*game:HttpGet\s*\([^)]+\)[^)]*\)/g, '-- [Remote script removed]');
        
        return code;
    }

    handleOpcodes(code) {
        // Common Moonsec opcode patterns
        
        // LOADK opcode
        code = code.replace(/Instruction\s*==\s*0\s*then[\s\S]*?Stack\[.*?\]\s*=\s*Constants\[(.*?)\]/g, 
            (match, idx) => `-- [LOADK: Load constant ${idx}]`);
        
        // MOVE opcode
        code = code.replace(/Instruction\s*==\s*1\s*then[\s\S]*?Stack\[.*?\]\s*=\s*Stack\[(.*?)\]/g,
            (match, idx) => `-- [MOVE: Copy stack value ${idx}]`);
        
        // CALL opcode
        code = code.replace(/Instruction\s*==\s*28\s*then/g, '-- [CALL opcode]');
        
        // RETURN opcode
        code = code.replace(/Instruction\s*==\s*30\s*then/g, '-- [RETURN opcode]');
        
        return code;
    }
}

module.exports = MoonsecDeobfuscator;
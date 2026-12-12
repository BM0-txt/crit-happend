import {test,expect} from 'vitest'
import {validRoll} from '../packages/shared/roll.js'
test('reject invalid actions',()=>{expect(validRoll({type:'roll',version:-1})).toBe(false)})

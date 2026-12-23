import {test,expect} from 'vitest'
import {searchKey} from '../apps/web/src/dashboard/inventorySearch.js'
test('inventory search accepts Croatian letters with or without diacritics',()=>{
  expect(searchKey(' ČĆĐŠŽ ')).toBe('ccdsz')
  expect(searchKey('Štit')).toBe(searchKey(' STIT '))
  expect(searchKey('Lančani oklop')).toContain('lancani')
})
import {validRoll} from '../packages/shared/roll.js'
test('reject invalid actions',()=>{expect(validRoll({type:'roll',version:-1})).toBe(false)})

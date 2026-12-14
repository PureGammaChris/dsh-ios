/** Offline check of what the host receives when the iOS playbook is registered. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerIosSkill, SCREENSHOT_GUIDANCE } from '../src/skill.ts'

test('screenshot guidance keeps the JSON default and conditions image reading on capability and consent', () => {
  let playbook
  const dispose = registerIosSkill({
    inject(services, setup) {
      assert.deepEqual(services, ['skills'])
      let cleanup
      setup({
        effect(register) { cleanup = register() },
        skills: {
          register(skill) {
            playbook = skill
            return () => { playbook = undefined }
          },
        },
      })
      return { dispose: cleanup }
    },
  })
  assert.equal(playbook.name, 'ios-ui-automation')
  assert.ok(playbook.content.includes(SCREENSHOT_GUIDANCE))
  assert.match(SCREENSHOT_GUIDANCE, /JSON summary/)
  assert.match(SCREENSHOT_GUIDANCE, /ios_sim_find_text.*ios_sim_ui_tree/)
  assert.match(SCREENSHOT_GUIDANCE, /route supports image input and the user explicitly permits sharing this capture/)
  assert.match(SCREENSHOT_GUIDANCE, /keep the image local/)
  assert.match(playbook.content, /Never compare screenshots or count pixels/)
  dispose()
  assert.equal(playbook, undefined)
})

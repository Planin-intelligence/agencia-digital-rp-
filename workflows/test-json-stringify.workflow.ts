import { workflow, node, apiKey } from '../decorators';

@workflow({
  name: '[RP] Test - JSON Stringify',
  active: true,
  webhook: '/webhook/test-json-stringify',
  webhookId: '0d2b9484-3fdf-4a3a-859e-86c67b5626a5',
})
export class TestJsonStringify {
  @apiKey()
  AUTHORIZATION: string;

  @node('Webhook')
  webhook() {
    return {
      httpMethod: 'POST,GET',
      responseMode: 'responseNode',
      respondWith: 'allIncomingItems',
    };
  }

  @node('Set', {
    parameters: {
      values: {
        string: [
          { name: 'corpo_array', value: '["par1","par2","par3"]' },
          { name: 'hashtags_array', value: '["#tech","#b2b"]' },
          { name: 'corpo_parsed_raw', value: '={{ JSON.stringify($json.corpo_array.split(",")) }}' },
          { name: 'hashtags_parsed_raw', value: '={{ JSON.stringify($json.hashtags_array.split(",")) }}' },
        ],
      },
    },
  })
  setProps() {
    return {};
  }

  @node('Postgres', {
    credential: 'Postgres',
    parameters: {
      operation: 'executeQuery',
      query: "SELECT '{{ $json.corpo_parsed_raw }}'::jsonb AS corpo, '{{ $json.hashtags_parsed_raw }}'::jsonb AS hashtags",
      additionalFields: {},
    },
  })
  pgQuery() {
    return {};
  }

  @node('Code', {
    parameters: {
      jsCode: `
const data = $input.first().json;
const rows = data && data.rowCount > 0 ? data.rows : data;
return [{ json: { success: true, teste: 'JSON.stringify works!', rows } }];
      `,
    },
  })
  codeResult() {
    return {};
  }

  @node('Respond', {
    parameters: {
      respondWith: 'json',
      responseBody: '={{ $json }}',
      statusCode: 200,
    },
  })
  respond() {
    return {};
  }
}

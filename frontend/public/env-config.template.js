window.AERODIAL_CONFIG = {
  ASTERISK_SERVER_IP: "${ASTERISK_SERVER_HOST}",
  ASTERISK_WS_PORT: "${ASTERISK_WS_PORT}",
  SIP_PASSWORD: "${SIP_PASSWORD}",             
  TELEMETRY_URL: "${TELEMETRY_URL}", 
  PSTN_GATEWAY_DOMAIN: "${PSTN_GATEWAY_DOMAIN}",
  PSTN_TRANSPORT: "${PSTN_TRANSPORT}",      
  KNOWN_SBCS: [
    { label: "Example SBC 1", domain: "sbc1.example.com" },
    { label: "Example SBC 2", domain: "sbc2.example.com" },
  ],
  CCAAS_PRESETS: [
    {
      id: "genesys_cloud",
      label: "Genesys Cloud (PureCloud)",
      headers: [
        { key: "x-inin-cnv", value: "sim-conv-uuid-1234-5678-9abc-def0" },
        {
          key: "User-to-User",
          value:
            "0073696d2d636f6e762d757569642d313233342d353637382d396162632d64656630;encoding=hex;purpose=isdn-uui;content=isdn-uui",
        },
      ],
    },
    {
      id: "five9",
      label: "Five9",
      headers: [
        { key: "X-product", value: "Sim_Product_V1" },
        { key: "X-calltype", value: "Inbound" },
        { key: "X-CampaignName", value: "Simulated_Support_Queue" },
        { key: "X-callid", value: "sim-call-123456" },
        { key: "X-ani", value: "+15551234567" },
        { key: "X-dnis", value: "+18005559999" },
        { key: "X-sessionid", value: "sim-session-abcdef1234567890" },
        { key: "X-domainid", value: "998877" },
        { key: "X-domainname", value: "Simulated_Test_Domain" },
        { key: "X-FS-Support", value: "update_display,send_info" },
        { key: "X-CallID", value: "sim-call-30000000" },
        { key: "X-CallDomainID", value: "998877" },
        { key: "X-CallSessionID", value: "sim-session-3AE1C65C" },
        { key: "X-CallDNIS", value: "5550199999" },
        { key: "X-CallCampaign", value: "Sim_Agency_Test" },
        { key: "X-CallStartTimestamp", value: "2026-03-14 12:00:00.000" },
        { key: "X-CallCampaignID", value: "9999" },
        { key: "X-CallANI", value: "5550198888" },
        { key: "X-UUI", value: "true" },
        { key: "X-Five9-Region", value: "TEST-REG" },
      ],
    },
    {
      id: "amazon",
      label: "AWS Connect",
      headers: [
        {
          key: "X-Amzn-TargetArn",
          value:
            "arn:aws:chime:us-east-1:111122223333:vc/sim-voice-connector-id",
        },
        {
          key: "X-Amzn-SourceArn",
          value:
            "arn:aws:connect:us-east-1:111122223333:instance/sim-instance-uuid",
        },
        { key: "X-Amzn-SourceAccount", value: "111122223333" },
        { key: "X-VoiceConnector-ID", value: "sim-voice-connector-id" },
        { key: "X-Amzn-ConnectContactId", value: "sim-contact-uuid-1234-5678" },
        {
          key: "X-Amzn-ConnectInitialContactId",
          value: "sim-contact-uuid-1234-5678",
        },
        { key: "X-Vine-ID", value: "sim-vine-uuid-9999" },
        {
          key: "User-to-User",
          value:
            "61726E3A6177733A636F6E6E6563743A75732D656173742D313A3131313132323232333333333A696E7374616E63652F73696D2D696E7374616E63652D75756964;encoding=hex",
        },
      ],
    },
    {
      id: "vonage",
      label: "Vonage",
      headers: [
        {
          key: "X-NVM-Routing",
          value:
            'appdtype="I", aver=1, apptype="callcentre", Acc="SimulatedCare", ca1="null", ca2="null", AccID=999999, Transport=001, NodeId=999',
        },
        {
          key: "X-NVM-Call-Guid",
          value: "sim-guid-1234-5678-9abc-def012345678",
        },
        { key: "X-RU", value: "+280999991001000000" },
        { key: "P-Attestation-Indicator", value: "C" },
        { key: "X-URI", value: "203.0.113.99" },
        { key: "X-Von-Ingress-IP", value: "198.51.100.3" },
      ],
    },
    {
      id: "nice",
      label: "NICE CXone",
      headers: [
        { key: "X-CXone-Tenant-ID", value: "sim-tenant-999999" },
        { key: "X-CXone-Contact-ID", value: "sim-contact-abcd-1234-5678" },
        { key: "X-CXone-Skill-ID", value: "88888" },
        { key: "X-CXone-Campaign-Name", value: "Simulated_Support" },
      ],
    },
    {
      id: "talkdesk",
      label: "Talkdesk",
      headers: [
        { key: "X-TD-AccountID", value: "sim-account-abc123" },
        { key: "X-TD-ContactID", value: "sim-contact-xyz789" },
        { key: "X-TD-Interaction-ID", value: "sim-interaction-999" },
      ],
    },
  ],
};

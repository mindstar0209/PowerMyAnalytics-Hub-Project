
function onInstall() {
    onOpen();
}

function onOpen() {
    const menu = SpreadsheetApp.getUi().createAddonMenu();
    try {
        if (!api.isAuthValid()) {
            throw new Error("Need authentication")
        }
        menu.addItem('Show Sidebar', 'showSidebar');
        menu.addItem('Log Out', 'signOut');
    } catch (e) {
        //console.log('Sheets: ' + 'Exception in onOpen():', e);
        menu.addItem('Log In', 'openAuthenticationDialog');
    }

    menu.addToUi();
}

function showSidebar() {
    // Show a 300px sidebar

    const html = HtmlService.createTemplateFromFile('index_authorized'); // PRODUCTION: Uncomment this
    //const html = HtmlService.createTemplateFromFile('index_authorized_dev'); // TEST
    SpreadsheetApp.getUi().showSidebar(html.evaluate().setTitle('Sheets Data Connector'));

    // Create installable triggers, using elevated permissions that are not available in onOpen()

    triggerCreateOnEdit();
    triggerCreateOnChange();
}

function openAuthenticationDialog() {
    const authorizationUrl = api.getOAuthService().getAuthorizationUrl();
    const html = HtmlService.createTemplateFromFile('index_unauthorized');
    html.authorizationUrl = authorizationUrl;

    SpreadsheetApp.getUi().showModalDialog(html.evaluate(), ' ');
}

function signOut() {
    api.resetAuth();
    closeSidebar();
    onOpen();
}

function closeModal() {
    const output = HtmlService.createHtmlOutput('<script>google.script.host.close();</script>');
    SpreadsheetApp.getUi().showModalDialog(output, 'Loading ...');
}

function closeSidebar() {
    const html = HtmlService.createHtmlOutput('<script>google.script.host.close();</script>');
    SpreadsheetApp.getUi().showSidebar(html.setTitle('Logging out ...'));
}

function showAlert(message: string) {
    var ui = SpreadsheetApp.getUi();
    ui.alert(message);
}

function showAlertConfirm(message: string) {
    var ui = SpreadsheetApp.getUi();
    var result = ui.alert(message, 'Are you sure you want to continue?', ui.ButtonSet.YES_NO);

    if (result == ui.Button.YES) {
    } else {
    }
}

function showAlertWithLink(message: string, linkLabel: string) {
    // Build the HTML explicitly for better formatting instead of using a template
    showAlertWithLinkExplicit(message, linkLabel);
    return;

    // Extract link from message
    const alertUrlStart = message.indexOf('http');
    let alertUrlEnd = message.indexOf(' ', alertUrlStart + 1);
    if (alertUrlEnd === -1) {
        alertUrlEnd = message.length - 1;
    }

    const url = message.substr(alertUrlStart, alertUrlEnd - alertUrlStart + 1);
    const alertUrl = url;
    const alertUrlLabel = linkLabel === '' ? url : linkLabel;
    const alertTextBefore = message.substr(0, alertUrlStart);
    const alertTextAfter = alertUrlEnd === message.length - 1 ? '' : message.substr(alertUrlEnd, message.length - alertUrlEnd);
    const alertTextAfterPeriod = alertUrlEnd === message.length - 1 ? '.' : ''; // Add period if message ends with link

    // Create HTML from template
    const html = HtmlService.createTemplateFromFile('index_alert');  
    html.alertUrl = alertUrl;
    html.alertUrlLabel = alertUrlLabel;
    html.alertTextBefore = alertTextBefore;
    html.alertTextAfter = alertTextAfter;
    html.alertTextAfterPeriod = alertTextAfterPeriod;

    const htmlOutput = html
        .evaluate()
        .setWidth(700)
        .setHeight(150);   

    SpreadsheetApp.getUi().showModalDialog(htmlOutput, 'Alert');
}

function showAlertWithLinkExplicit(message: string, linkLabel: string) {
    // Extract link from message
    const alertUrlStart = message.indexOf('http');
    let alertUrlEnd = message.indexOf(' ', alertUrlStart + 1);
    if (alertUrlEnd === -1) {
        alertUrlEnd = message.length - 1;
    }

    const url = message.substr(alertUrlStart, alertUrlEnd - alertUrlStart + 1);
    const alertUrl = url;
    const alertUrlLabel = linkLabel === '' ? url : linkLabel;
    let alertTextBefore = message.substr(0, alertUrlStart);
    let alertTextAfter = alertUrlEnd === message.length - 1 ? '' : message.substr(alertUrlEnd, message.length - alertUrlEnd);
    let alertTextAfterPeriod = alertUrlEnd === message.length - 1 ? '.' : ''; // Add period if message ends with link

    // Create HTML explicitly for better formatting
    alertTextBefore = showAlertInsertBreaks(alertTextBefore);
    alertTextAfter = showAlertInsertBreaks(alertTextAfter);

    const html = 
        '<style>' +
            'body { margin: 0px; }' +
            'a:link { font-size: 16px; color: #008ccb !important; text-decoration: none !important; cursor: pointer; }' +
        '</style>' +
        '<div style="font-family: Roboto,Helvetica Neue,sans-serif">' +
            alertTextBefore +
            '<a href="' + alertUrl + '" target="_blank">' + alertUrlLabel + '</a>' +
            alertTextAfter + alertTextAfterPeriod +
        '</div>';

    const htmlOutput = HtmlService.createHtmlOutput(html)
        .setWidth(700)
        .setHeight(150);   
        
    SpreadsheetApp.getUi().showModalDialog(htmlOutput, 'Alert');
}

function showAlertInsertBreaks(message: string) {
    // Insert breaks for formatting
    message = message.replace(/\n/g, '<br/>');
    message = message.replace(/ \| /g, '<br/><br/>');
    message = message.replace(/\(Execution ID/, '<br/><br/>(Execution ID');
    return message;
}

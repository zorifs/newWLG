pipeline {
    agent {
        label 'master'
    }
    environment {
        CI = 'false'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                echo 'Installing dependencies...'
                script {
                    // Use caching for dependencies
                    sh 'yarn install --frozen-lockfile'
                }
            }
        }

        stage('Build') {
            steps {
                echo 'Building the React app...'
                script {
                    sh 'yarn build'
                }
            }
        }

        stage('Deploy to Nginx') {
            steps {
                script {
                    // Set the directory for the current build
                    def buildDir = "/var/www/casino_react_ui/build${BUILD_NUMBER}"

                    // Create the target directory if it doesn't exist
                    sh "mkdir -p ${buildDir}"

                    // Copy only necessary build artifacts to the Nginx directory
                    sh "cp -r build/* ${buildDir}"

                    // Update Nginx configuration to serve the latest build
                    sh 'sed -i "s#build[0-9]*#build${BUILD_NUMBER}#g" /etc/nginx/conf.d/windiamondgamz.conf'

                    // Restart Nginx to apply the changes
                    sh 'sudo systemctl restart nginx'
                }
            }
        }
    }

    post {
        always {
            echo 'Post-processing...'
        }

        success {
            echo "Build #${BUILD_NUMBER} succeeded!"
        }

        failure {
            echo 'Build failed!'
        }
    }
}
pipeline {
    agent any
    environment {
        IMAGE = "ai-interviewpro:${BUILD_NUMBER}"
        REGISTRY = credentials('docker-registry-url')   // e.g. <acct>.dkr.ecr.ap-south-1.amazonaws.com
    }
    stages {
        stage('Checkout') { steps { checkout scm } }
        stage('Install & Test') {
            steps { sh 'cd backend && npm ci || npm install && node -c server.js && node -c evaluator.js && node -c questions.js' }
        }
        stage('Docker Build') { steps { sh 'docker build -t $IMAGE .' } }
        stage('Push to ECR') {
            steps {
                sh '''
                  aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin $REGISTRY
                  docker tag $IMAGE $REGISTRY/ai-interviewpro:${BUILD_NUMBER}
                  docker push $REGISTRY/ai-interviewpro:${BUILD_NUMBER}
                '''
            }
        }
        stage('Deploy to EC2') {
            steps {
                sshagent(['ec2-ssh-key']) {
                    sh '''
                      ssh -o StrictHostKeyChecking=no ec2-user@$EC2_HOST "
                        cd ~/ai-interviewpro && git pull &&
                        docker compose pull && docker compose up -d --build &&
                        docker image prune -f"
                    '''
                }
            }
        }
        stage('Health Check') {
            steps { sh 'sleep 5 && curl -f http://$EC2_HOST/api/health' }
        }
    }
    post {
        success { echo 'AI InterviewPro deployed successfully.' }
        failure { echo 'Pipeline failed — check stage logs.' }
    }
}
